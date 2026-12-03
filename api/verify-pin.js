// Cashier PIN verification (default PIN 2393 unless overridden via CASHIER_PIN env var; set CASHIER_PIN=off to disable)
const crypto = require('crypto');

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const rawPin = process.env.CASHIER_PIN;
  const expectedPin = rawPin === undefined || String(rawPin).trim() === ''
    ? '2393'
    : String(rawPin).trim();
  const required = expectedPin.toLowerCase() !== 'off';

  if (req.method === 'GET') {
    return res.status(200).json({ required });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!required) {
    return res.status(200).json({ required: false, ok: true });
  }

  const submitted = String((req.body && req.body.pin) || '').trim();
  if (safeEqual(submitted, expectedPin)) {
    return res.status(200).json({ required: true, ok: true });
  }

  return res.status(401).json({ required: true, ok: false, error: 'Неверный PIN-код' });
};
