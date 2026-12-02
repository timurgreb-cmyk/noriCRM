const { GoogleGenAI } = require('@google/genai');
const { createClient } = require('@supabase/supabase-js');
const { sendWhatsAppMessage, sendWhatsAppFile } = require('./_green-api');

// Initialize Supabase client
function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

// Initialize Gemini client
function getGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

module.exports = async (req, res) => {
  // CORS Configuration
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    
    // Check if webhook is incoming message
    if (body.typeWebhook && body.typeWebhook !== 'incomingMessageReceived') {
      return res.status(200).json({ status: 'ignored_webhook_type', type: body.typeWebhook });
    }

    const senderData = body.senderData || {};
    const messageData = body.messageData || {};

    const chatId = senderData.chatId || senderData.sender;
    if (!chatId) {
      return res.status(200).json({ status: 'no_chat_id' });
    }

    const phone = chatId.replace('@c.us', '').replace('@g.us', '');
    
    // Ignore group chats automatically
    if (chatId.includes('@g.us')) {
      return res.status(200).json({ status: 'ignored_group_chat' });
    }

    // White-list filter (set ALLOWED_PHONES=* to allow all customers)
    const allowedPhonesStr = String(process.env.ALLOWED_PHONES || '+77073137879').trim();
    if (allowedPhonesStr !== '*') {
      const allowedDigitsList = allowedPhonesStr.split(',').map(p => p.trim().replace(/\D/g, '').slice(-8));
      const incomingDigits = phone.replace(/\D/g, '').slice(-8);
      if (incomingDigits && !allowedDigitsList.includes(incomingDigits)) {
        console.log(`Phone ${phone} (${incomingDigits}) not in ALLOWED_PHONES list (${allowedPhonesStr}). Bot ignored message.`);
        return res.status(200).json({ status: 'phone_not_allowed', phone });
      }
    }
    let text = '';
    let mediaPart = null;

    if (messageData.typeMessage === 'textMessage') {
      text = messageData.textMessageData?.textMessage || '';
    } else if (messageData.typeMessage === 'extendedTextMessage') {
      text = messageData.extendedTextMessageData?.text || '';
    } else if (messageData.typeMessage === 'audioMessage' || messageData.typeMessage === 'voiceMessage') {
      const downloadUrl = messageData.fileMessageData?.downloadUrl;
      if (downloadUrl) {
        try {
          const audioResp = await fetch(downloadUrl);
          const arrayBuf = await audioResp.arrayBuffer();
          mediaPart = {
            inlineData: {
              mimeType: 'audio/ogg',
              data: Buffer.from(arrayBuf).toString('base64')
            }
          };
          text = '[Голосовое сообщение]';
        } catch (err) {
          console.error('Error fetching voice message:', err);
        }
      }
    } else if (messageData.typeMessage === 'imageMessage' || messageData.typeMessage === 'documentMessage') {
      const downloadUrl = messageData.fileMessageData?.downloadUrl;
      const fileName = messageData.fileMessageData?.fileName || 'document';
      const isPdf = fileName.toLowerCase().endsWith('.pdf') || messageData.typeMessage === 'documentMessage';
      const mimeType = isPdf ? 'application/pdf' : 'image/jpeg';
      
      if (downloadUrl) {
        try {
          const fileResp = await fetch(downloadUrl);
          const arrayBuf = await fileResp.arrayBuffer();
          mediaPart = {
            inlineData: {
              mimeType: mimeType,
              data: Buffer.from(arrayBuf).toString('base64')
            }
          };
          text = '[Чек/Квитанция Kaspi]';
        } catch (err) {
          console.error('Error fetching image/document:', err);
        }
      }
    }

    if (!text.trim() && !mediaPart) {
      return res.status(200).json({ status: 'empty_message' });
    }

    const supabase = getSupabase();
    const ai = getGemini();

    if (!supabase) {
      return res.status(500).json({ error: 'SUPABASE_URL or SUPABASE_ANON_KEY missing' });
    }
    if (!ai) {
      return res.status(500).json({ error: 'GEMINI_API_KEY missing' });
    }

    // 1. Fetch existing conversation or init new
    let { data: conv } = await supabase
      .from('conversations')
      .select('*')
      .eq('phone', phone)
      .maybeSingle();

    let messages = conv ? (conv.messages || []) : [];

    // Check for explicit trigger words for human operator
    const lowerText = text.toLowerCase();
    const humanTrigger = /(человек|оператор|админ|менеджер|позови|свяжи|жалоба|ошибка в чеке|адам|операторды)/i.test(lowerText);
    
    if (humanTrigger) {
      const takeoverReply = lowerText.includes('адам') || lowerText.includes('операторды')
        ? "Секунд, операторға бағыттадым."
        : "Минутку, передаю диалог администратору.";

      const updatedMessages = [
        ...messages,
        { role: 'user', content: text },
        { role: 'assistant', content: takeoverReply }
      ];

      if (conv) {
        await supabase.from('conversations').update({
          messages: updatedMessages,
          is_human_takeover: true,
          requires_human: true,
          updated_at: new Date().toISOString()
        }).eq('phone', phone);
      } else {
        await supabase.from('conversations').insert([{
          phone: phone,
          messages: updatedMessages,
          is_human_takeover: true,
          requires_human: true
        }]);
      }

      await sendWhatsAppMessage(chatId, takeoverReply);
      return res.status(200).json({ status: 'escalated_to_human', reply: takeoverReply });
    }

    // 2. Fetch available menu items with full descriptions and compositions
    const { data: menuData } = await supabase.from('menu').select('name, price, category, description').eq('is_available', true);
    const menuFormatted = (menuData || []).map(item => `- ${item.name} (${item.price}₸)${item.description ? ': ' + item.description : ''}`).join('\n');

    // 3. System Instructions for Gemini with Strict Context Rules
    const orderSiteUrl = process.env.PUBLIC_ORDER_URL || 'https://nori-crm.vercel.app/order';
    const systemInstruction = `Ты — живой оператор WhatsApp доставки суши, пиццы и фастфуда "SUSHI CITY" в Алматы. Твоя задача — вести диалог логично, помнить все сообщения и отвечать максимально коротко (1 предложение).

ПРАВИЛА ДИАЛОГА:
1. ПАМЯТЬ И КОНТЕКСТ ДИАЛОГА:
   - Внимательно смотри ИСТОРИЮ ПЕРЕПИСКИ!
   - Если клиент выбрал блюдо (например: Аригато Сет), ищи его точную цену в списке меню ниже (Аригато Сет = 9390₸).
   - Если клиент назвал адрес, запоминай его и больше не спрашивай адрес.
   - Когда известны и блюдо, и адрес, и клиент спрашивает "Сколько к оплате?": НАЗЫВАЙ ТОЧНУЮ ЦЕНУ ИМЕННО ЭТОГО БЛЮДА:
     Пример: "Аригато Сет на пр. Абая 150 кв 33 — к оплате 9390₸, доставка 30-45 минут. Оплата Kaspi Gold или наличными."
   - Если клиент просит меню: "Здравствуйте! Вот наше меню и онлайн-заказ: ${orderSiteUrl}".

2. ОФИЦИАЛЬНЫЙ ПРАЙС-ЛИСТ (БЕРИ ЦЕНЫ ТОЛЬКО ОТСЮДА):
${menuFormatted}

3. СТИЛЬ:
- 0 смайликов / 0 эмодзи.
- 1 короткое четкое предложение.
- На языке клиента (русский / казахский).

4. ОФОРМЛЕНИЕ ЗАКАЗА (СКРЫТЫЙ JSON):
Когда клиент выбрал блюда и назвал адрес:
\`\`\`json
{
  "order_complete": true,
  "name": "Клиент",
  "address": "полный адрес из чата",
  "items": [
    {"name": "Точное название из меню", "quantity": 1, "price": 9290}
  ],
  "total": 9290
}
\`\`\``;

    // 4. Format conversation history directly into prompt for 100% reliable context memory
    let conversationTranscript = '';
    if (messages.length > 0) {
      conversationTranscript = 'ИСТОРИЯ ПРЕДЫДУЩЕЙ ПЕРЕПИСКИ С ЭТИМ КЛИЕНТОМ:\n' + 
        messages.map(m => `${(m.role === 'user' || m.role === 'customer') ? 'Клиент' : 'Оператор'}: ${m.content}`).join('\n') + '\n\n';
    }

    const currentPromptText = `${conversationTranscript}НОВОЕ СООБЩЕНИЕ ОТ КЛИЕНТА СЕЙЧАС: "${text}"\n\nТвой ответ (1 короткое предложение, найди точную цену заказанных клиентом позиций из списка меню, учитывай всю историю переписки):`;

    const contents = [];
    if (mediaPart) {
      contents.push({
        role: 'user',
        parts: [mediaPart, { text: currentPromptText }]
      });
    } else {
      contents.push({
        role: 'user',
        parts: [{ text: currentPromptText }]
      });
    }

    // 5. Generate content using Gemini API
    let response;
    const modelsToTry = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let lastError = null;

    for (const modelName of modelsToTry) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.1
          }
        });
        if (response && response.text) break;
      } catch (err) {
        console.warn(`Model ${modelName} error, trying fallback...`, err.message);
        lastError = err;
      }
    }

    if (!response && lastError) {
      throw lastError;
    }

    const rawBotReply = response.text || 'К сожалению, возникла ошибка. Попробуйте написать еще раз.';

    // 6. Parse for completed order JSON, Receipt confirmation JSON, or Human escalation JSON
    let cleanBotReply = rawBotReply;
    let orderData = null;
    let receiptData = null;
    let requiresHumanData = null;

    let jsonMatch = rawBotReply.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    let jsonStr = jsonMatch ? jsonMatch[1] : null;

    if (!jsonStr) {
      const rawMatch = rawBotReply.match(/\{[\s\S]*?"(order_complete|receipt_verified|requires_human)"\s*:\s*true[\s\S]*?\}/);
      if (rawMatch) jsonStr = rawMatch[0];
    }

    if (jsonStr) {
      try {
        const parsed = JSON.parse(jsonStr.trim());
        if (parsed) {
          if (parsed.order_complete || parsed.items) {
            orderData = parsed;
          }
          if (parsed.receipt_verified) {
            receiptData = parsed;
          }
          if (parsed.requires_human) {
            requiresHumanData = parsed;
          }
          cleanBotReply = rawBotReply
            .replace(/```(?:json)?\s*[\s\S]*?\s*```/gi, '')
            .replace(/\{[\s\S]*?"(order_complete|receipt_verified|requires_human)"\s*:\s*true[\s\S]*?\}/g, '')
            .trim();
        }
      } catch (e) {
        console.error('JSON parse error:', e);
      }
    }

    // 7. If receipt verified, update existing order status to 'paid'
    if (receiptData) {
      const { data: existingOrders } = await supabase
        .from('orders')
        .select('*')
        .eq('phone', phone)
        .order('created_at', { ascending: false })
        .limit(1);

      if (existingOrders && existingOrders.length > 0) {
        const latestOrder = existingOrders[0];
        await supabase
          .from('orders')
          .update({ status: 'ready' })
          .eq('id', latestOrder.id);
        console.log(`Order #${latestOrder.id} marked as PAID via Kaspi receipt!`);
      }
    }

    // 8. If order complete, create row in Supabase 'orders'
    if (orderData) {
      const { data: insertedOrder, error: orderErr } = await supabase
        .from('orders')
        .insert([{
          phone: phone,
          name: orderData.name || 'Клиент WhatsApp',
          address: orderData.address || 'Самовывоз / Уточнить',
          items: orderData.items || [],
          total: orderData.total || 0,
          status: 'new'
        }])
        .select();

      if (orderErr) {
        console.error('Error creating order in Supabase:', orderErr);
      } else {
        console.log('Order created successfully in Supabase:', insertedOrder);
      }
    }


    // 8. Save updated conversation history
    // 8. Save updated conversation history (Upsert ensuring 100% atomic persistence)
    const updatedMessages = [
      ...messages,
      { role: 'user', content: text },
      { role: 'assistant', content: cleanBotReply }
    ];

    const isHumanNeeded = !!requiresHumanData;

    try {
      const { error: upsertErr } = await supabase
        .from('conversations')
        .upsert({
          phone: phone,
          messages: updatedMessages,
          requires_human: isHumanNeeded ? true : (conv ? conv.requires_human : false),
          is_human_takeover: isHumanNeeded ? true : (conv ? conv.is_human_takeover : false),
          updated_at: new Date().toISOString()
        }, { onConflict: 'phone' });

      if (upsertErr) {
        console.error('[Supabase] Error upserting conversation:', upsertErr);
      } else {
        console.log(`[Supabase] Conversation successfully updated for ${phone}. Total messages: ${updatedMessages.length}`);
      }
    } catch (dbErr) {
      console.error('[Supabase] Fatal DB exception during conversation save:', dbErr);
    }

    let shouldSendPdf = false;
    if (cleanBotReply.includes('[SEND_MENU_PDF]')) {
      shouldSendPdf = true;
      cleanBotReply = cleanBotReply.replace(/\[SEND_MENU_PDF\]/g, '').trim();
    }

    // 9. Send text message back to WhatsApp
    await sendWhatsAppMessage(chatId, cleanBotReply);

    // 10. Send PDF file via Green-API only if PUBLIC_MENU_PDF_URL is configured
    if (shouldSendPdf && process.env.PUBLIC_MENU_PDF_URL) {
      await sendWhatsAppFile(chatId, process.env.PUBLIC_MENU_PDF_URL, 'sushi_city_menu_2026.pdf', 'Меню SUSHI CITY');
    }

    return res.status(200).json({
      status: 'success',
      reply: cleanBotReply,
      pdfSent: Boolean(shouldSendPdf && process.env.PUBLIC_MENU_PDF_URL),
      orderCreated: !!orderData
    });

  } catch (err) {
    console.error('Webhook handler error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
