/**
 * Shared Green-API helper (underscore prefix keeps Vercel from exposing it as an HTTP route).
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

function formatKzChatId(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';
  if (raw.includes('@c.us') || raw.includes('@g.us')) return raw;
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = '7' + digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith('7')) {
    digits = '7' + digits;
  }
  return `${digits}@c.us`;
}

async function sendWhatsAppMessage(phoneOrChatId, message) {
  const instanceId = process.env.GREEN_API_INSTANCE_ID;
  const token = process.env.GREEN_API_TOKEN;

  if (!instanceId || !token) {
    console.warn('[Green-API] Instance ID or Token missing in process.env');
    return { sent: false, statusCode: 0, error: 'GREEN_API_INSTANCE_ID or GREEN_API_TOKEN missing' };
  }

  const chatId = formatKzChatId(phoneOrChatId);
  if (!chatId) {
    return { sent: false, statusCode: 400, error: 'Invalid phone number' };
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
      return { sent: false, statusCode: response.status, data };
    }
    return { sent: true, statusCode: response.status, data };
  } catch (err) {
    console.error('[Green-API] Network error:', err);
    return { sent: false, statusCode: 0, error: err.message };
  }
}

async function sendWhatsAppFile(phoneOrChatId, fileUrl, fileName, caption) {
  const instanceId = process.env.GREEN_API_INSTANCE_ID;
  const token = process.env.GREEN_API_TOKEN;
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
  formatKzChatId,
  sendWhatsAppMessage,
  sendWhatsAppFile,
};
