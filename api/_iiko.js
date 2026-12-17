// Server-side integration with iikoCloud API (for iikoWeb / iiko Front)
// Works automatically once IIKO_API_LOGIN is set in environment variables.

const fs = require('fs');
const path = require('path');

const DEFAULT_IIKO_BASE = 'https://api-ru.iiko.services';
const TOKEN_TTL_MS = 45 * 60 * 1000;
const CACHE_TTL_MS = 10 * 60 * 1000;

let tokenCache = { token: '', apiLogin: '', expiresAt: 0 };
let metaCache = {
  apiLogin: '',
  expiresAt: 0,
  organizationId: '',
  organizationName: '',
  terminalGroupId: '',
  terminalGroupName: '',
  deliveryOrderTypeId: '',
  pickupOrderTypeId: '',
  orderTypes: [],
  paymentTypes: [],
  products: [],
  productByNormName: new Map(),
};

function getIikoConfig() {
  const apiLogin = String(process.env.IIKO_API_LOGIN || process.env.IIKO_API_KEY || '').trim();
  const clientSecret = String(process.env.IIKO_CLIENT_SECRET || '').trim();
  const appId = String(process.env.IIKO_APP_ID || '').trim();
  const baseUrl = String(process.env.IIKO_API_URL || DEFAULT_IIKO_BASE).trim().replace(/\/+$/, '');
  return {
    apiLogin,
    clientSecret,
    appId,
    baseUrl,
    organizationId: String(process.env.IIKO_ORGANIZATION_ID || '').trim(),
    terminalGroupId: String(process.env.IIKO_TERMINAL_GROUP_ID || '').trim(),
    autoSend: String(process.env.IIKO_AUTO_SEND || 'true').trim().toLowerCase() !== 'false',
    sendPayments: String(process.env.IIKO_SEND_PAYMENTS || 'false').trim().toLowerCase() === 'true',
  };
}

function normalizeName(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`().,:;!?/\\+-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizePhoneForIiko(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '+77000000000';
  if (digits.length === 11 && digits.startsWith('8')) {
    return '+7' + digits.slice(1);
  }
  if (digits.length === 10) {
    return '+7' + digits;
  }
  return '+' + digits;
}

function loadMenuOverrideMap() {
  const candidates = [
    path.join(process.cwd(), 'iiko-menu-map.json'),
    path.join(__dirname, '..', 'iiko-menu-map.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          return raw;
        }
      }
    } catch {}
  }
  return {};
}

async function iikoPost(baseUrl, endpoint, body, token = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body || {}),
      signal: controller.signal,
    });
    const text = await res.text();
    let json = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { raw: text };
    }
    if (!res.ok) {
      const msg = json.errorDescription || json.error || json.message || `HTTP ${res.status}`;
      const err = new Error(`iiko ${endpoint}: ${msg}`);
      err.status = res.status;
      err.details = json;
      throw err;
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

async function getAccessToken(cfg) {
  const now = Date.now();
  const cacheKey = `${cfg.apiLogin}:${cfg.clientSecret}:${cfg.appId}`;
  if (tokenCache.token && tokenCache.apiLogin === cacheKey && now < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  let data;
  if (cfg.clientSecret) {
    const v2Body = { apiKey: cfg.apiLogin, clientSecret: cfg.clientSecret };
    if (cfg.appId) v2Body.appId = cfg.appId;
    data = await iikoPost(cfg.baseUrl, '/api/v2/access_token', v2Body);
  } else {
    data = await iikoPost(cfg.baseUrl, '/api/1/access_token', { apiLogin: cfg.apiLogin });
  }

  const token = data && (data.token || data.accessToken);
  if (!token) {
    throw new Error('iiko access_token did not return token');
  }
  tokenCache = {
    token,
    apiLogin: cacheKey,
    expiresAt: now + TOKEN_TTL_MS,
  };
  return token;
}

async function getIikoContext(forceRefresh = false) {
  const cfg = getIikoConfig();
  if (!cfg.apiLogin) {
    throw new Error('IIKO_API_LOGIN is not configured');
  }

  const now = Date.now();
  if (!forceRefresh && metaCache.apiLogin === cfg.apiLogin && metaCache.organizationId && now < metaCache.expiresAt) {
    return { cfg, token: await getAccessToken(cfg), meta: metaCache };
  }

  const token = await getAccessToken(cfg);

  // 1. Organization
  const orgRes = await iikoPost(cfg.baseUrl, '/api/1/organizations', { returnAdditionalInfo: false }, token);
  const orgs = Array.isArray(orgRes.organizations) ? orgRes.organizations : [];
  if (!orgs.length) {
    throw new Error('No organizations found for this IIKO_API_LOGIN');
  }
  const selectedOrg = (cfg.organizationId && orgs.find((o) => o.id === cfg.organizationId)) || orgs[0];
  const organizationId = selectedOrg.id;

  // 2. Terminal Group (includeDisabled: true ensures groups in sleep/standby are also visible)
  const tgRes = await iikoPost(
    cfg.baseUrl,
    '/api/1/terminal_groups',
    { organizationIds: [organizationId], includeDisabled: true },
    token
  );
  const tgGroups = [
    ...(Array.isArray(tgRes.terminalGroups) ? tgRes.terminalGroups : []),
    ...(Array.isArray(tgRes.terminalGroupsInSleep) ? tgRes.terminalGroupsInSleep : []),
  ];
  const flatTerminals = [];
  for (const g of tgGroups) {
    const items = Array.isArray(g.items) ? g.items : [];
    for (const item of items) flatTerminals.push(item);
  }
  if (!flatTerminals.length) {
    throw new Error('No terminal groups found for organization in iikoCloud');
  }
  const selectedTg = (cfg.terminalGroupId && flatTerminals.find((t) => t.id === cfg.terminalGroupId)) || flatTerminals[0];

  // 3. Order Types (Delivery & Pickup)
  const otRes = await iikoPost(cfg.baseUrl, '/api/1/deliveries/order_types', { organizationIds: [organizationId] }, token);
  const otGroups = Array.isArray(otRes.orderTypes) ? otRes.orderTypes : [];
  const orderTypes = [];
  for (const g of otGroups) {
    const items = Array.isArray(g.items) ? g.items : [];
    for (const item of items) {
      if (!item.isDeleted) orderTypes.push(item);
    }
  }
  const deliveryType =
    orderTypes.find((t) => t.orderServiceType === 'DeliveryByCourier') ||
    orderTypes.find((t) => /доставк/i.test(t.name || '')) ||
    orderTypes[0];
  const pickupType =
    orderTypes.find((t) => t.orderServiceType === 'DeliveryPickUp' || t.orderServiceType === 'DeliveryByClient') ||
    orderTypes.find((t) => /самовывоз/i.test(t.name || '')) ||
    deliveryType;

  // 4. Payment Types
  const ptRes = await iikoPost(cfg.baseUrl, '/api/1/payment_types', { organizationIds: [organizationId] }, token);
  const paymentTypes = (Array.isArray(ptRes.paymentTypes) ? ptRes.paymentTypes : []).filter((p) => !p.isDeleted);

  // 5. External Menu v3 (/api/2/menu + /api/menu/v3/by_id) with fallback to /api/1/nomenclature
  const products = [];
  const menusRes = await iikoPost(cfg.baseUrl, '/api/2/menu', {}, token);
  const extMenus = Array.isArray(menusRes.externalMenus) ? menusRes.externalMenus : [];
  if (extMenus.length > 0) {
    const targetMenuId = String(process.env.IIKO_EXTERNAL_MENU_ID || extMenus[0].id);
    const menuData = await iikoPost(
      cfg.baseUrl,
      '/api/menu/v3/by_id',
      { externalMenuId: targetMenuId, organizationId },
      token
    );
    const groups = Array.isArray(menuData.itemsGroups) ? menuData.itemsGroups : [];
    for (const grp of groups) {
      const grpItems = Array.isArray(grp.items) ? grp.items : [];
      for (const it of grpItems) {
        if (!it || it.isHidden) continue;
        const firstSize = Array.isArray(it.sizePrices) && it.sizePrices[0];
        products.push({
          id: it.productId || it.itemId || it.id,
          name: String(it.name || '').trim(),
          code: (firstSize && firstSize.sku) || it.sku || '',
          type: 'Product',
          price: firstSize && Number.isFinite(Number(firstSize.price)) ? Number(firstSize.price) : undefined,
        });
      }
    }
  } else {
    try {
      const nomRes = await iikoPost(cfg.baseUrl, '/api/1/nomenclature', { organizationId }, token);
      const rawProducts = Array.isArray(nomRes.products) ? nomRes.products : [];
      for (const p of rawProducts) {
        if (!p.isDeleted && (p.type === 'Dish' || p.type === 'Good' || p.type === 'Product' || !p.type)) {
          products.push({ id: p.id, name: p.name, code: p.code, type: p.type });
        }
      }
    } catch (nomErr) {
      console.warn('iiko /api/1/nomenclature fallback unavailable:', nomErr.message);
    }
  }

  const productByNormName = new Map();
  for (const p of products) {
    const norm = normalizeName(p.name);
    if (norm && !productByNormName.has(norm)) {
      productByNormName.set(norm, p);
    }
  }

  metaCache = {
    apiLogin: cfg.apiLogin,
    expiresAt: now + CACHE_TTL_MS,
    organizationId,
    organizationName: selectedOrg.name || '',
    terminalGroupId: selectedTg.id,
    terminalGroupName: selectedTg.name || '',
    deliveryOrderTypeId: deliveryType ? deliveryType.id : '',
    pickupOrderTypeId: pickupType ? pickupType.id : '',
    orderTypes: orderTypes.map((t) => ({ id: t.id, name: t.name, orderServiceType: t.orderServiceType })),
    paymentTypes: paymentTypes.map((p) => ({ id: p.id, name: p.name, code: p.code, paymentTypeKind: p.paymentTypeKind })),
    products: products.map((p) => ({ id: p.id, name: p.name, code: p.code, type: p.type })),
    productByNormName,
  };

  return { cfg, token, meta: metaCache };
}

function matchProduct(itemName, meta, overrideMap) {
  if (!itemName) return null;
  const rawName = String(itemName).trim();
  const overrideId = overrideMap[rawName] || overrideMap[normalizeName(rawName)];
  if (overrideId) {
    const byId = meta.products.find((p) => p.id === overrideId);
    if (byId) return byId;
    return { id: overrideId, name: rawName };
  }

  const norm = normalizeName(rawName);
  if (meta.productByNormName.has(norm)) {
    return meta.productByNormName.get(norm);
  }

  // Fallback fuzzy containment match
  for (const [pNorm, prod] of meta.productByNormName.entries()) {
    if (pNorm === norm) return prod;
    if (pNorm.length >= 5 && norm.length >= 5 && (pNorm.includes(norm) || norm.includes(pNorm))) {
      return prod;
    }
  }
  return null;
}

function splitStreetAndHouse(streetStr) {
  const s = String(streetStr || '').trim();
  if (!s) return { street: 'Не указана', house: '1' };
  const match = s.match(/^(.*?)[,\s]+(\d+[а-яА-Яa-zA-Z/-]*)$/);
  if (match && match[1].trim()) {
    return { street: match[1].trim(), house: match[2].trim() };
  }
  return { street: s, house: '1' };
}

function extractOrderParts(order) {
  const rawItems = Array.isArray(order.items) ? order.items : [];
  const metaItem = rawItems.find((it) => it && it.__meta === true) || {};
  const dishes = rawItems.filter((it) => it && !it.__meta);
  const deliveryType = metaItem.deliveryType || (/самовывоз/i.test(order.address || '') ? 'pickup' : 'delivery');
  const addressParts = metaItem.addressParts || {};
  return { dishes, metaItem, deliveryType, addressParts };
}

async function sendOrderToIiko(order) {
  const cfg = getIikoConfig();
  if (!cfg.apiLogin) {
    return { ok: false, skipped: true, code: 'iiko_not_configured', error: 'IIKO_API_LOGIN not configured' };
  }

  try {
    const { token, meta } = await getIikoContext(false);
    const overrideMap = loadMenuOverrideMap();
    const { dishes, metaItem, deliveryType, addressParts } = extractOrderParts(order);

    const matchedItems = [];
    const unmatchedNames = [];

    for (const dish of dishes) {
      const qty = Math.max(1, Number(dish.qty || dish.quantity || 1));
      const matched = matchProduct(dish.name, meta, overrideMap);
      if (matched) {
        const entry = {
          productId: matched.id,
          type: 'Product',
          amount: qty,
        };
        if (Number.isFinite(Number(dish.price)) && Number(dish.price) >= 0) {
          entry.price = Number(dish.price);
        }
        matchedItems.push(entry);
      } else {
        unmatchedNames.push(`${dish.name} x${qty}`);
      }
    }

    if (!matchedItems.length) {
      return {
        ok: false,
        code: 'iiko_no_matched_products',
        error: 'Ни одно блюдо из заказа не найдено в номенклатуре iiko',
        unmatchedNames,
      };
    }

    const commentLines = [];
    if (metaItem.paymentMethod) {
      const payLabel = metaItem.paymentMethod === 'cash' ? 'Наличные' : 'Kaspi / Перевод';
      commentLines.push(`Оплата: ${payLabel}${metaItem.cashChangeFrom ? ` (сдача с ${metaItem.cashChangeFrom})` : ''}`);
    }
    if (metaItem.cutlery) commentLines.push(`Приборы: ${metaItem.cutlery}`);
    if (metaItem.timeLabel) commentLines.push(`Время: ${metaItem.timeLabel}`);
    if (metaItem.comment) commentLines.push(`Комментарий клиента: ${metaItem.comment}`);
    if (unmatchedNames.length) {
      commentLines.push(`Не сопоставлено с iiko: ${unmatchedNames.join(', ')}`);
    }

    const orderPayload = {
      externalNumber: String(order.id || ''),
      phone: normalizePhoneForIiko(order.phone),
      orderTypeId: deliveryType === 'pickup' ? meta.pickupOrderTypeId : meta.deliveryOrderTypeId,
      customer: {
        name: String(order.name || 'Клиент с сайта').trim(),
        type: 'one-time',
      },
      comment: commentLines.join(' | ').slice(0, 500),
      items: matchedItems,
    };

    if (deliveryType !== 'pickup') {
      const fullAddr = String(order.address || addressParts.street || 'Алматы, ЖК Асыл Арман д.9').trim();
      commentLines.unshift(`Адрес: ${fullAddr}`);
      orderPayload.comment = commentLines.join(' | ').slice(0, 500);
      orderPayload.deliveryPoint = {
        address: {
          type: 'city',
          line1: fullAddr.slice(0, 250),
          flat: addressParts.apt ? String(addressParts.apt) : undefined,
          entrance: addressParts.entrance ? String(addressParts.entrance) : undefined,
          floor: addressParts.floor ? String(addressParts.floor) : undefined,
          doorphone: addressParts.intercom ? String(addressParts.intercom) : undefined,
        },
        comment: fullAddr.slice(0, 255),
      };
    }

    if (cfg.sendPayments && meta.paymentTypes.length && Number(order.total) > 0) {
      const isCash = metaItem.paymentMethod === 'cash';
      const pt =
        meta.paymentTypes.find((p) => (isCash ? p.paymentTypeKind === 'Cash' : p.paymentTypeKind !== 'Cash')) ||
        meta.paymentTypes[0];
      if (pt) {
        orderPayload.payments = [
          {
            paymentTypeKind: pt.paymentTypeKind,
            sum: Number(order.total),
            paymentTypeId: pt.id,
            isProcessedExternally: false,
          },
        ];
      }
    }

    const createRes = await iikoPost(
      cfg.baseUrl,
      '/api/1/deliveries/create',
      {
        organizationId: meta.organizationId,
        terminalGroupId: meta.terminalGroupId,
        createOrderSettings: { transportToFrontTimeout: 15 },
        order: orderPayload,
      },
      token
    );

    const orderInfo = createRes.orderInfo || {};
    const isErr = orderInfo.creationStatus === 'Error';
    const errInfo = orderInfo.errorInfo || {};
    if (isErr) {
      return {
        ok: false,
        code: errInfo.code || 'iiko_order_error',
        error: errInfo.message || errInfo.description || 'iiko rejected order',
        creationStatus: orderInfo.creationStatus,
        unmatchedNames,
      };
    }
    return {
      ok: true,
      iikoOrderId: orderInfo.id || null,
      creationStatus: orderInfo.creationStatus || 'InProgress',
      unmatchedNames,
    };
  } catch (err) {
    console.error('sendOrderToIiko error:', err);
    return {
      ok: false,
      code: 'iiko_api_error',
      error: err.message || 'iikoCloud request failed',
    };
  }
}

module.exports = {
  getIikoConfig,
  getIikoContext,
  matchProduct,
  loadMenuOverrideMap,
  sendOrderToIiko,
};
