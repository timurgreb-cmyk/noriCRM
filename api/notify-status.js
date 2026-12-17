// WhatsApp Order Status Notification Route
const { sendWhatsAppMessage } = require('./_green-api');

function buildStatusMessage({ orderId, status, reason, total }) {
  const totalPart = Number.isFinite(Number(total)) && Number(total) > 0
    ? ` на сумму ${Math.round(Number(total)).toLocaleString('ru-RU')} тг`
    : '';

  if (status === 'new') {
    return `Спасибо за заказ в SUSHI CITY! Ваш заказ #${orderId}${totalPart} получен и передан кассиру. Мы сообщим, как только кухня начнёт приготовление.`;
  }
  if (status === 'ready' || status === 'accepted') {
    return `Здравствуйте! Ваш заказ #${orderId} принят в работу. SUSHI CITY`;
  }
  if (status === 'cooked') {
    return `Ваш заказ #${orderId} готов. SUSHI CITY`;
  }
  if (status === 'delivering') {
    return `Ваш заказ #${orderId} передан курьеру и уже доставляется. SUSHI CITY`;
  }
  if (status === 'completed' || status === 'done') {
    return `Ваш заказ #${orderId} выполнен. Приятного аппетита! SUSHI CITY`;
  }
  if (status === 'cancelled') {
    const reasonPart = reason ? ` Причина: ${reason}.` : '';
    return `Ваш заказ #${orderId} в SUSHI CITY был отменён.${reasonPart} Если возникли вопросы, напишите нам в ответ.`;
  }
  return `Статус вашего заказа #${orderId} в SUSHI CITY обновлён: ${status}.`;
}

async function handler(req, res) {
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
    const { orderId, phone, status, reason, total } = req.body || {};

    if (!orderId || !phone || !status) {
      return res.status(400).json({ error: 'orderId, phone, and status are required' });
    }

    const messageText = buildStatusMessage({ orderId, status, reason, total });
    const result = await sendWhatsAppMessage(phone, messageText);

    return res.status(200).json({
      success: true,
      sent: Boolean(result.sent),
      provider: result.provider || 'none',
      statusCode: result.statusCode || 0,
      orderId,
      message: messageText,
    });
  } catch (err) {
    console.error('Error in notify-status:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}

module.exports = handler;
module.exports.buildStatusMessage = buildStatusMessage;
