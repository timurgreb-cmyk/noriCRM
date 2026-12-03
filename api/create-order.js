// Server-side order insertion into Supabase with diagnostic status codes
const { createClient } = require('@supabase/supabase-js');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, code: 'method_not_allowed', error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const address = String(body.address || '').trim() || 'Самовывоз';
    const items = Array.isArray(body.items) ? body.items : [];
    const total = Number(body.total);
    const status = String(body.status || 'new').trim() || 'new';

    if (!name || !phone || !items.length || !Number.isFinite(total)) {
      return res.status(400).json({
        ok: false,
        code: 'validation_error',
        error: 'name, phone, items, and total are required',
      });
    }

    const url = String(process.env.SUPABASE_URL || '').trim();
    const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
    if (!url || !key) {
      return res.status(503).json({
        ok: false,
        code: 'env_missing',
        error: 'SUPABASE_URL or SUPABASE_ANON_KEY missing',
      });
    }

    const supabase = createClient(url, key);
    const { data, error } = await supabase
      .from('orders')
      .insert([{ name, phone, address, items, total: Math.round(total), status }])
      .select();

    if (error || !data || !data[0]) {
      return res.status(502).json({
        ok: false,
        code: 'db_error',
        error: (error && error.message) || 'Failed to insert order',
      });
    }

    return res.status(200).json({ ok: true, order: data[0] });
  } catch (err) {
    console.error('Error in create-order:', err);
    return res.status(500).json({
      ok: false,
      code: 'server_error',
      error: err.message || 'Internal server error',
    });
  }
};
