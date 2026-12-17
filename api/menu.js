// Live Menu API with Supabase overrides for the Admin Panel (/admin)
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const OVERRIDE_CATEGORY = '__override__';

function checkPin(req) {
  const expected = String(process.env.CASHIER_PIN || '2393').trim();
  if (!expected || expected.toLowerCase() === 'off') return true;
  const headerPin = req.headers && req.headers['x-cashier-pin'];
  const bodyPin = req.body && req.body.pin;
  const queryPin = req.query && req.query.pin;
  return String(headerPin || bodyPin || queryPin || '').trim() === expected;
}

function getSupabase() {
  const url = String(process.env.SUPABASE_URL || '').trim();
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return null;
  return createClient(url, key);
}

function loadBaseMenuDoc() {
  const candidates = [
    path.join(process.cwd(), 'public', 'order', 'menu.json'),
    path.join(process.cwd(), 'noriCRM', 'public', 'order', 'menu.json'),
    path.join(__dirname, '..', 'public', 'order', 'menu.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (parsed && Array.isArray(parsed.categories)) {
          return parsed;
        }
      }
    } catch {}
  }
  return { version: 1, config: {}, categories: [] };
}

function parseMeta(descStr) {
  if (!descStr) return {};
  try {
    const parsed = JSON.parse(descStr);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function fetchOverrides(supabase) {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('menu')
      .select('id, name, description, price, category, is_available')
      .eq('category', OVERRIDE_CATEGORY);
    if (error || !Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}

function mergeMenuWithOverrides(baseDoc, overrideRows, isPublicView) {
  const doc = JSON.parse(JSON.stringify(baseDoc));
  const byUid = new Map();
  for (const row of overrideRows) {
    if (row && row.name) byUid.set(String(row.name), row);
  }

  const seenUids = new Set();
  for (const cat of doc.categories || []) {
    const nextItems = [];
    for (const item of cat.items || []) {
      const uid = String(item.uid || item.id || '');
      seenUids.add(uid);
      const ov = byUid.get(uid);
      const merged = { ...item, available: true, hasOverride: false };
      if (ov) {
        const meta = parseMeta(ov.description);
        if (meta.name) merged.name = String(meta.name);
        if (typeof meta.weight === 'string') merged.weight = meta.weight;
        if (typeof meta.desc === 'string') merged.desc = meta.desc;
        if (meta.img) merged.img = meta.img;
        if (Number.isFinite(Number(ov.price)) && Number(ov.price) >= 0) {
          merged.price = Math.round(Number(ov.price));
        }
        merged.available = ov.is_available !== false;
        merged.hasOverride = true;
      }
      if (!isPublicView || merged.available !== false) {
        nextItems.push(merged);
      }
    }
    cat.items = nextItems;
  }

  // Append custom newly added items from admin panel
  for (const row of overrideRows) {
    const uid = String(row.name || '');
    if (!uid || seenUids.has(uid)) continue;
    const meta = parseMeta(row.description);
    if (!meta.isNew || !meta.categoryId) continue;
    const targetCat = (doc.categories || []).find((c) => c.id === meta.categoryId) || (doc.categories || [])[0];
    if (!targetCat) continue;
    const available = row.is_available !== false;
    if (isPublicView && !available) continue;
    targetCat.items.push({
      uid,
      name: String(meta.name || uid),
      weight: String(meta.weight || ''),
      price: Math.round(Number(row.price) || 0),
      img: String(meta.img || targetCat.img || 'img/cat_sets.jpg'),
      desc: String(meta.desc || ''),
      lines: [],
      available,
      hasOverride: true,
      isNew: true,
    });
  }

  return doc;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-cashier-pin');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const supabase = getSupabase();

  if (req.method === 'GET') {
    try {
      const baseDoc = loadBaseMenuDoc();
      const overrides = await fetchOverrides(supabase);
      const isPublicView = String((req.query && req.query.public) || '') === '1';
      const merged = mergeMenuWithOverrides(baseDoc, overrides, isPublicView);
      return res.status(200).json(merged);
    } catch (err) {
      console.error('GET /api/menu error:', err);
      return res.status(500).json({ ok: false, error: err.message || 'Failed to load menu' });
    }
  }

  if (req.method === 'POST') {
    if (!checkPin(req)) {
      return res.status(401).json({ ok: false, error: 'Неверный PIN-код' });
    }
    if (!supabase) {
      return res.status(503).json({ ok: false, error: 'Supabase не настроен' });
    }

    try {
      const body = req.body || {};
      const action = String(body.action || 'upsert');

      if (action === 'reset' && body.uid) {
        const uid = String(body.uid).trim();
        const { error } = await supabase
          .from('menu')
          .delete()
          .eq('category', OVERRIDE_CATEGORY)
          .eq('name', uid);
        if (error) return res.status(502).json({ ok: false, error: error.message });
        return res.status(200).json({ ok: true, action: 'reset', uid });
      }

      if (action === 'upsert') {
        const uid = String(body.uid || '').trim();
        const price = Math.round(Number(body.price));
        if (!uid || !Number.isFinite(price) || price < 0) {
          return res.status(400).json({ ok: false, error: 'Укажите uid и корректную цену' });
        }

        const metaPayload = {
          name: String(body.name || '').trim(),
          weight: typeof body.weight === 'string' ? body.weight.trim() : undefined,
          desc: typeof body.desc === 'string' ? body.desc.trim() : undefined,
          categoryId: body.categoryId ? String(body.categoryId).trim() : undefined,
          img: body.img ? String(body.img).trim() : undefined,
          isNew: Boolean(body.isNew),
        };
        const isAvailable = body.available !== false;

        const { data: existing } = await supabase
          .from('menu')
          .select('id')
          .eq('category', OVERRIDE_CATEGORY)
          .eq('name', uid)
          .limit(1);

        if (existing && existing.length > 0) {
          const { error } = await supabase
            .from('menu')
            .update({
              price,
              is_available: isAvailable,
              description: JSON.stringify(metaPayload),
            })
            .eq('id', existing[0].id);
          if (error) return res.status(502).json({ ok: false, error: error.message });
        } else {
          const { error } = await supabase.from('menu').insert([
            {
              name: uid,
              category: OVERRIDE_CATEGORY,
              price,
              is_available: isAvailable,
              description: JSON.stringify(metaPayload),
            },
          ]);
          if (error) return res.status(502).json({ ok: false, error: error.message });
        }

        return res.status(200).json({ ok: true, uid, price, available: isAvailable });
      }

      return res.status(400).json({ ok: false, error: 'Неизвестное действие' });
    } catch (err) {
      console.error('POST /api/menu error:', err);
      return res.status(500).json({ ok: false, error: err.message || 'Server error' });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
};
