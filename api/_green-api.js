/**
 * Shared WhatsApp Business sender (supports both Meta WhatsApp Business Cloud API and Green-API).
 * Underscore prefix keeps Vercel from exposing this file as an HTTP route.
 */

function resolveGreenApiHost(instanceId) {
  const envHost = String(process.env.GREEN_API_HOST || '').trim().replace(/\/+$/, '');
  if (envHost) return envHost;
  const idStr = String(instanceId || '').trim();
  if (/^\d{4}/.test(idStr)) {
    return `https://${idStr.slice(0, 4)}.api.greenapi.com`;
  }
  return 'https://api.green-api.com';
}

function normalizeKzDigits(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = '7' + digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith('7')) {
    digits = '7' + digits;
  }
  return digits;
}

function formatKzChatId(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';
  if (raw.includes('@c.us') || raw.includes('@g.us')) return raw;
  const digits = normalizeKzDigits(raw);
  return digits ? `${digits}@c.us` : '';
}

function isWhatsAppConfigured() {
  const hasCloud = Boolean(
    String(process.env.WHATSAPP_CLOUD_TOKEN || '').trim() &&
    String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim()
  );
  const hasGreen = Boolean(
    String(process.env.GREEN_API_INSTANCE_ID || '').trim() &&
    String(process.env.GREEN_API_TOKEN || '').trim()
  );
  return hasCloud || hasGreen;
}

async function sendViaMetaCloudApi(phone, message) {
  const token = String(process.env.WHATSAPP_CLOUD_TOKEN || '').trim();
  const phoneNumberId = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const version = String(process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
  const toDigits = normalizeKzDigits(phone);

  if (!toDigits) {
    return { sent: false, provider: 'meta_cloud', statusCode: 400, error: 'Invalid phone number' };
  }

  const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toDigits,
        type: 'text',
        text: { preview_url: false, body: message },
      }),
    });
    const text = await response.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = text; }

    if (!response.ok) {
      console.error('[WhatsApp Cloud API] HTTP error:', response.status, data);
      return { sent: false, provider: 'meta_cloud', statusCode: response.status, data };
    }
    return { sent: true, provider: 'meta_cloud', statusCode: response.status, data };
  } catch (err) {
    console.error('[WhatsApp Cloud API] Network error:', err);
    return { sent: false, provider: 'meta_cloud', statusCode: 0, error: err.message };
  }
}

async function sendViaGreenApi(phoneOrChatId, message) {
  const instanceId = String(process.env.GREEN_API_INSTANCE_ID || '').trim();
  const token = String(process.env.GREEN_API_TOKEN || '').trim();
  const chatId = formatKzChatId(phoneOrChatId);

  if (!chatId) {
    return { sent: false, provider: 'green_api', statusCode: 400, error: 'Invalid phone number' };
  }

  const host = resolveGreenApiHost(instanceId);
  const url = `${host}/waInstance${instanceId}/sendMessage/${token}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId, message }),
    });
    const text = await response.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = text; }

    if (!response.ok) {
      console.error('[Green-API] HTTP error:', response.status, data);
      return { sent: false, provider: 'green_api', statusCode: response.status, data };
    }
    return { sent: true, provider: 'green_api', statusCode: response.status, data };
  } catch (err) {
    console.error('[Green-API] Network error:', err);
    return { sent: false, provider: 'green_api', statusCode: 0, error: err.message };
  }
}

async function sendWhatsAppMessage(phoneOrChatId, message) {
  const hasCloud = Boolean(
    String(process.env.WHATSAPP_CLOUD_TOKEN || '').trim() &&
    String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim()
  );
  if (hasCloud) {
    return sendViaMetaCloudApi(phoneOrChatId, message);
  }

  const hasGreen = Boolean(
    String(process.env.GREEN_API_INSTANCE_ID || '').trim() &&
    String(process.env.GREEN_API_TOKEN || '').trim()
  );
  if (hasGreen) {
    return sendViaGreenApi(phoneOrChatId, message);
  }

  return {
    sent: false,
    provider: 'none',
    statusCode: 0,
    error: 'WhatsApp credentials not configured (set WHATSAPP_CLOUD_TOKEN + WHATSAPP_PHONE_NUMBER_ID or GREEN_API_INSTANCE_ID + GREEN_API_TOKEN)',
  };
}

async function sendWhatsAppFile(phoneOrChatId, fileUrl, fileName, caption) {
  const instanceId = String(process.env.GREEN_API_INSTANCE_ID || '').trim();
  const token = String(process.env.GREEN_API_TOKEN || '').trim();
  if (!instanceId || !token || !fileUrl) return { sent: false };

  const chatId = formatKzChatId(phoneOrChatId);
  if (!chatId) return { sent: false };

  const host = resolveGreenApiHost(instanceId);
  const url = `${host}/waInstance${instanceId}/sendFileByUrl/${token}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chatId,
        urlFile: fileUrl,
        fileName,
        caption,
      }),
    });
    return { sent: Boolean(response.ok), statusCode: response.status };
  } catch (err) {
    console.error('[Green-API] sendFileByUrl error:', err);
    return { sent: false, error: err.message };
  }
}

module.exports = {
  resolveGreenApiHost,
  normalizeKzDigits,
  formatKzChatId,
  isWhatsAppConfigured,
  sendWhatsAppMessage,
  sendWhatsAppFile,
};
