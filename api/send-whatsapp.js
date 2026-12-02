// Direct WhatsApp message sender for cashier operator replies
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
    const { phone, message } = req.body || {};
    const text = String(message || '').trim();
    if (!phone || !text) {
      return res.status(400).json({ error: 'phone and message are required' });
    }

    const result = await sendWhatsAppMessage(phone, text);
    return res.status(200).json({
      success: Boolean(result.sent),
      sent: Boolean(result.sent),
      statusCode: result.statusCode || 0,
    });
  } catch (err) {
    console.error('Error in send-whatsapp:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
