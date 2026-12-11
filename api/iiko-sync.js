// Diagnostic & manual sync endpoint for iikoCloud / iiko Front integration
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const { getIikoConfig, getIikoContext, matchProduct, loadMenuOverrideMap, sendOrderToIiko } = require('./_iiko');

function checkPin(req) {
  const expected = String(process.env.CASHIER_PIN || '2393').trim();
  if (!expected || expected.toLowerCase() === 'off') return true;
  const queryPin = req.query && req.query.pin;
  const headerPin = req.headers && req.headers['x-cashier-pin'];
  const bodyPin = req.body && req.body.pin;
  const provided = String(queryPin || headerPin || bodyPin || '').trim();
  return provided === expected;
}

function loadSiteMenu() {
  const candidates = [
    path.join(process.cwd(), 'public', 'order', 'menu.json'),
    path.join(process.cwd(), 'noriCRM', 'public', 'order', 'menu.json'),
    path.join(__dirname, '..', 'public', 'order', 'menu.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (Array.isArray(parsed)) return parsed;
        if (parsed && Array.isArray(parsed.items)) return parsed.items;
      }
    } catch {}
  }
  return [];
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-cashier-pin');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (!checkPin(req)) {
    return res.status(401).json({ ok: false, code: 'unauthorized', error: 'Invalid or missing cashier PIN' });
  }

  const cfg = getIikoConfig();
  if (!cfg.apiLogin) {
    return res.status(200).json({
      ok: false,
      configured: false,
      code: 'iiko_not_configured',
      message: 'IIKO_API_LOGIN пока не задан. Добавьте его в Vercel Environment Variables и сделайте Redeploy.',
    });
  }

  try {
    if (req.method === 'GET') {
      const { meta } = await getIikoContext(true);
      const siteMenu = loadSiteMenu();
      const overrideMap = loadMenuOverrideMap();

      const matched = [];
      const unmatched = [];

      for (const item of siteMenu) {
        const name = item && item.name;
        if (!name) continue;
        const hit = matchProduct(name, meta, overrideMap);
        if (hit) {
          matched.push({ siteName: name, iikoName: hit.name, iikoId: hit.id });
        } else {
          unmatched.push(name);
        }
      }

      return res.status(200).json({
        ok: true,
        configured: true,
        autoSend: cfg.autoSend,
        organization: { id: meta.organizationId, name: meta.organizationName },
        terminalGroup: { id: meta.terminalGroupId, name: meta.terminalGroupName },
        orderTypes: meta.orderTypes,
        paymentTypes: meta.paymentTypes,
        iikoProductsCount: meta.products.length,
        siteMenuCount: siteMenu.length,
        matchedCount: matched.length,
        unmatchedCount: unmatched.length,
        unmatchedItems: unmatched,
      });
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      let order = body.order || null;

      if (!order && body.orderId) {
        const url = String(process.env.SUPABASE_URL || '').trim();
        const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
        if (!url || !key) {
          return res.status(503).json({ ok: false, code: 'env_missing', error: 'Supabase env missing' });
        }
        const supabase = createClient(url, key);
        const { data, error } = await supabase.from('orders').select('*').eq('id', body.orderId).single();
        if (error || !data) {
          return res.status(404).json({ ok: false, code: 'order_not_found', error: 'Order not found' });
        }
        order = data;
      }

      if (!order) {
        return res.status(400).json({ ok: false, code: 'validation_error', error: 'orderId or order is required' });
      }

      const result = await sendOrderToIiko(order);
      return res.status(result.ok ? 200 : 502).json(result);
    }

    return res.status(405).json({ ok: false, code: 'method_not_allowed', error: 'Method not allowed' });
  } catch (err) {
    console.error('iiko-sync error:', err);
    return res.status(502).json({
      ok: false,
      configured: true,
      code: 'iiko_error',
      error: err.message || 'Failed to sync with iikoCloud',
    });
  }
};
