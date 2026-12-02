// Green-API Status Notification Route
const { sendWhatsAppMessage } = require('./_green-api');

module.exports = async (req, res) => {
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
    const { orderId, phone, status, reason } = req.body || {};

    if (!orderId || !phone || !status) {
      return res.status(400).json({ error: 'orderId, phone, and status are required' });
    }

    let messageText = '';
    if (status === 'ready' || status === 'accepted') {
      messageText = `Ваш заказ #${orderId} принят кассиром SUSHI CITY! Кухня уже начала приготовление.`;
    } else if (status === 'completed') {
      messageText = `Ваш заказ #${orderId} выполнен и передан клиенту. Приятного аппетита! Спасибо, что выбрали SUSHI CITY.`;
    } else if (status === 'cancelled') {
      const reasonPart = reason ? ` Причина: ${reason}.` : '';
      messageText = `Ваш заказ #${orderId} в SUSHI CITY был отменён.${reasonPart} Если возникли вопросы, напишите нам в ответ.`;
    } else {
      messageText = `Статус вашего заказа #${orderId} в SUSHI CITY обновлён: ${status}.`;
    }

    const result = await sendWhatsAppMessage(phone, messageText);

    return res.status(200).json({
      success: true,
      sent: Boolean(result.sent),
      statusCode: result.statusCode || 0,
      orderId,
      message: messageText,
    });
  } catch (err) {
    console.error('Error in notify-status:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
