/* =========================================================================
   SUSHI CITY — Cashier Incoming-Orders Dashboard (app.js)
   ========================================================================= */

const THEME_STORAGE_KEY = 'sushicity-cashier-theme';
const ORDERS_STORAGE_KEY = 'noricrm_orders';
const SOUND_STORAGE_KEY = 'sushicity-cashier-sound';

let supabaseClient = null;
let audioCtx = null;
let audioUnlocked = false;
let soundEnabled = true;
try {
  if (localStorage.getItem(SOUND_STORAGE_KEY) === 'off') soundEnabled = false;
} catch {}

let orders = [];
let activeFilter = 'all';
let searchQuery = '';
let col3Tab = 'completed';
let currentModalOrderId = null;

// Repeating alarm state for unaccepted "new" orders
let mutedNewIds = new Set();
let lastKnownNewIds = new Set();

// Menu cache for manual phone orders
let phoneMenuCatalog = null;
let phoneSelectedCategory = 'all';
let phoneCart = {};
let phoneDeliveryType = 'delivery';
let phonePayMethod = 'kaspi';

// WhatsApp conversations state
let currentSelectedPhone = null;
let conversationsList = [];

/* ---------- Helpers ---------- */
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtCurrency(n) {
  return `${Math.round(Number(n) || 0).toLocaleString('ru-RU')} ₸`;
}

function normalizeKzDigits(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('8')) digits = '7' + digits.slice(1);
  else if (!digits.startsWith('7')) digits = '7' + digits;
  return digits.slice(0, 11);
}

function formatKzPhone(raw) {
  const d = normalizeKzDigits(raw);
  if (!d) return '';
  const b = d.slice(1);
  let out = '+7';
  if (b.length > 0) out += ' (' + b.slice(0, 3);
  if (b.length >= 3) out += ')';
  if (b.length > 3) out += ' ' + b.slice(3, 6);
  if (b.length > 6) out += '-' + b.slice(6, 8);
  if (b.length > 8) out += '-' + b.slice(8, 10);
  return out;
}

function waDirectUrl(phone) {
  const digits = normalizeKzDigits(phone);
  return digits ? `https://wa.me/${digits}` : 'https://wa.me/';
}

function getRelativeTimeString(isoString) {
  const diff = Math.max(0, Date.now() - new Date(isoString).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'только что';
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  return `${hours} ч ${minutes % 60} м`;
}

function getWaitMinutes(isoString) {
  return Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 60000));
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}

function copyToClipboard(text, fieldName) {
  if (!navigator.clipboard || !navigator.clipboard.writeText) return;
  navigator.clipboard.writeText(text).then(() => {
    showToast(`${fieldName}: скопировано`);
  }).catch(() => {});
}

/* ---------- Order Metadata Parsing (Zero-Migration JSONB) ---------- */
function rawItemsArray(items) {
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (typeof items === 'string') {
    try {
      const parsed = JSON.parse(items);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }
  return [];
}

function parseOrderItems(items) {
  return rawItemsArray(items).filter((it) => it && !it.__meta);
}

function extractOrderMeta(order) {
  const raw = rawItemsArray(order?.items);
  const meta = raw.find((it) => it && it.__meta === true);
  if (meta) {
    return {
      deliveryType: meta.deliveryType === 'pickup' ? 'pickup' : 'delivery',
      addressParts: meta.addressParts || { street: order.address || '', entrance: '', floor: '', apt: '', intercom: '' },
      paymentMethod: meta.paymentMethod === 'cash' ? 'cash' : 'kaspi',
      cashChangeFrom: Number(meta.cashChangeFrom) || 0,
      paid: Boolean(meta.paid),
      cutlery: Number.isFinite(Number(meta.cutlery)) ? Number(meta.cutlery) : 2,
      timeLabel: meta.timeLabel || 'Как можно скорее',
      isPreorder: Boolean(meta.isPreorder),
      comment: meta.comment || '',
      source: meta.source || 'site',
      cancelReason: meta.cancelReason || '',
    };
  }

  // Fallback heuristics for legacy / WhatsApp AI-bot orders
  const addr = String(order?.address || '');
  const lower = addr.toLowerCase();
  const isPickup = lower.includes('самовывоз');
  const isCash = lower.includes('налич');
  const isPreorder = /\d{1,2}:\d{2}/.test(addr) || lower.includes('завтра');
  return {
    deliveryType: isPickup ? 'pickup' : 'delivery',
    addressParts: { street: addr, entrance: '', floor: '', apt: '', intercom: '' },
    paymentMethod: isCash ? 'cash' : 'kaspi',
    cashChangeFrom: 0,
    paid: order?.status === 'completed',
    cutlery: 2,
    timeLabel: isPreorder ? 'По времени' : 'Как можно скорее',
    isPreorder,
    comment: '',
    source: lower.includes('whatsapp') ? 'whatsapp' : 'site',
    cancelReason: '',
  };
}

function buildItemsPayloadWithMeta(order, metaPatch) {
  const dishes = parseOrderItems(order.items);
  const curMeta = extractOrderMeta(order);
  return [...dishes, { __meta: true, ...curMeta, ...metaPatch }];
}

/* ---------- Sound Synth & Repeating Alarm ---------- */
function playToneSegment(freq, startTime, duration, volume, waveType = 'sine') {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = waveType;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration);
}

function updateAudioUnlockBanner() {
  const banner = document.getElementById('audio-unlock-banner');
  if (!banner) return;
  banner.hidden = !soundEnabled || audioUnlocked;
}

function unlockAudioContext(playSample = false) {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    audioUnlocked = true;
    updateAudioUnlockBanner();
    if (playSample) {
      const now = audioCtx.currentTime;
      playToneSegment(880, now, 0.14, 0.25, 'sine');
      playToneSegment(1174.66, now + 0.1, 0.2, 0.3, 'sine');
    }
  } catch {}
}

function playBellSound() {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(() => {
        audioUnlocked = true;
        updateAudioUnlockBanner();
      }).catch(() => {});
    }
    if (audioCtx.state === 'running') {
      audioUnlocked = true;
      updateAudioUnlockBanner();
    }
    const now = audioCtx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.42;
      playToneSegment(783.99, start, 0.24, 0.38, 'triangle');
      playToneSegment(1046.5, start + 0.12, 0.34, 0.48, 'sine');
    }
  } catch {}
}

function updateSoundButtonUI() {
  const btn = document.getElementById('btn-sound-toggle');
  const lbl = document.getElementById('sound-toggle-label');
  if (!btn || !lbl) return;
  lbl.textContent = soundEnabled ? 'Звук: Вкл' : 'Звук: Выкл';
  btn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
}

function updateAlarmBanner() {
  const banner = document.getElementById('alarm-banner');
  const textEl = document.getElementById('alarm-banner-text');
  if (!banner || !textEl) return;
  const newOrders = orders.filter((o) => o.status === 'new');
  if (newOrders.length === 0) {
    banner.hidden = true;
    return;
  }
  const hasUnmuted = newOrders.some((o) => !mutedNewIds.has(o.id));
  banner.hidden = false;
  textEl.textContent = hasUnmuted
    ? `Новых непринятых заказов: ${newOrders.length} — ожидают подтверждения`
    : `Новых непринятых заказов: ${newOrders.length} (сигнал приглушён)`;
}

function startAlarmLoop() {
  setInterval(() => {
    if (!soundEnabled) return;
    const unmutedNew = orders.filter((o) => o.status === 'new' && !mutedNewIds.has(o.id));
    if (unmutedNew.length > 0) {
      playBellSound();
    }
  }, 10000);
}

/* ---------- Theme Switcher ---------- */
function applyThemeUI() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const cur = meta ? meta.content : 'dark';
  const lbl = document.getElementById('theme-toggle-label');
  if (lbl) lbl.textContent = cur === 'light' ? 'Тёмная' : 'Светлая';
}

function toggleTheme() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) return;
  const next = meta.content === 'light' ? 'dark' : 'light';
  meta.content = next;
  try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch {}
  applyThemeUI();
}

/* ---------- Storage & Supabase ---------- */
function setConnectionBadge(mode, label) {
  const pill = document.getElementById('connection-status');
  const txt = document.getElementById('connection-text');
  if (!pill || !txt) return;
  pill.classList.remove('is-online', 'is-local');
  pill.classList.add(mode === 'online' ? 'is-online' : 'is-local');
  txt.textContent = label;
}

function loadLocalOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    orders = Array.isArray(parsed) ? parsed : [];
  } catch {
    orders = [];
  }
  reconcileNewOrderIds(false);
}

function saveLocalOrders() {
  try { localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders)); } catch {}
}

function reconcileNewOrderIds(triggerSound = true) {
  const currentNewIds = new Set(orders.filter((o) => o.status === 'new').map((o) => o.id));
  let brandNew = false;
  currentNewIds.forEach((id) => {
    if (!lastKnownNewIds.has(id)) {
      brandNew = true;
      mutedNewIds.delete(id);
    }
  });
  lastKnownNewIds = currentNewIds;
  if (brandNew && triggerSound) {
    playBellSound();
    showToast('Поступил новый заказ', 'info');
  }
  updateAlarmBanner();
}

async function initSupabase() {
  try {
    const res = await fetch('/api/config');
    if (!res.ok) throw new Error('Config API error');
    const cfg = await res.json();
    const sdk = window.supabase;
    if (cfg.supabaseUrl && cfg.supabaseKey && sdk && sdk.createClient) {
      supabaseClient = sdk.createClient(cfg.supabaseUrl, cfg.supabaseKey);
      const ok = await loadRealOrders(false);
      if (ok) {
        setConnectionBadge('online', 'Supabase Online');
        subscribeToRealtimeOrders();
        return true;
      }
    }
  } catch {}
  supabaseClient = null;
  setConnectionBadge('local', 'Локальный режим');
  loadLocalOrders();
  renderBoard();
  updateStats();
  return false;
}

async function loadRealOrders(notifyNew = true) {
  if (!supabaseClient) return false;
  try {
    const { data, error } = await supabaseClient
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(150);
    if (error) throw error;
    orders = data || [];
    reconcileNewOrderIds(notifyNew);
    renderBoard();
    updateStats();
    return true;
  } catch {
    return false;
  }
}

function subscribeToRealtimeOrders() {
  if (!supabaseClient) return;
  setInterval(() => loadRealOrders(true), 5000);
  supabaseClient
    .channel('orders-realtime')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
      if (!orders.some((o) => o.id === payload.new.id)) {
        orders.unshift(payload.new);
        reconcileNewOrderIds(true);
        renderBoard();
        updateStats();
      }
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
      const idx = orders.findIndex((o) => o.id === payload.new.id);
      if (idx !== -1) {
        orders[idx] = payload.new;
        reconcileNewOrderIds(false);
        renderBoard();
        updateStats();
        if (currentModalOrderId === payload.new.id && document.getElementById('details-dialog')?.open) {
          openDetails(payload.new.id);
        }
      }
    })
    .subscribe();
}

/* ---------- KPI Stats ---------- */
function updateStats() {
  const todayStr = new Date().toDateString();
  const todayOrders = orders.filter((o) => new Date(o.created_at).toDateString() === todayStr);
  const activeOrders = todayOrders.filter((o) => o.status === 'new' || o.status === 'ready');
  const completedOrders = todayOrders.filter((o) => o.status === 'completed');
  const cancelledOrders = todayOrders.filter((o) => o.status === 'cancelled');

  const validToday = todayOrders.filter((o) => o.status !== 'cancelled');
  const revenue = completedOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const pipelineSum = activeOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const avgCheck = validToday.length > 0
    ? Math.round(validToday.reduce((s, o) => s + (Number(o.total) || 0), 0) / validToday.length)
    : 0;

  let kaspiSum = 0;
  let cashSum = 0;
  completedOrders.forEach((o) => {
    const meta = extractOrderMeta(o);
    const val = Number(o.total) || 0;
    if (meta.paymentMethod === 'cash') cashSum += val;
    else kaspiSum += val;
  });

  document.getElementById('stat-orders-today').textContent = String(validToday.length);
  document.getElementById('stat-active-sub').textContent = `Активных: ${activeOrders.length}`;
  document.getElementById('stat-revenue-today').textContent = fmtCurrency(revenue);
  document.getElementById('stat-pipeline-sub').textContent = `В работе: ${fmtCurrency(pipelineSum)}`;
  document.getElementById('stat-kaspi-today').textContent = fmtCurrency(kaspiSum);
  document.getElementById('stat-cash-today').textContent = fmtCurrency(cashSum);
  document.getElementById('stat-avg-check').textContent = fmtCurrency(avgCheck);
  document.getElementById('stat-completed-today').textContent = String(completedOrders.length);
  document.getElementById('stat-cancelled-sub').textContent = `Отменено: ${cancelledOrders.length}`;
}

/* ---------- Filtering & Board Rendering ---------- */
function matchesFilterAndSearch(order, meta, items) {
  if (activeFilter === 'delivery' && meta.deliveryType !== 'delivery') return false;
  if (activeFilter === 'pickup' && meta.deliveryType !== 'pickup') return false;
  if (activeFilter === 'unpaid' && meta.paid) return false;
  if (activeFilter === 'preorder' && !meta.isPreorder) return false;

  const q = searchQuery.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    String(order.id || ''),
    order.name || '',
    order.phone || '',
    order.address || '',
    meta.comment || '',
    ...items.map((it) => it.name || ''),
  ].join(' ').toLowerCase();
  return hay.includes(q);
}

function createOrderCard(order) {
  const meta = extractOrderMeta(order);
  const items = parseOrderItems(order.items);
  const waitMin = getWaitMinutes(order.created_at);
  const isUrgent = order.status === 'new' && waitMin >= 10;

  let timerClass = 'badge--timer';
  if (order.status === 'new' || order.status === 'ready') {
    if (waitMin >= 15) timerClass = 'badge--timer-urgent';
    else if (waitMin >= 7) timerClass = 'badge--timer-warn';
  }

  const card = document.createElement('article');
  card.className = `order-card${isUrgent ? ' order-card--urgent' : ''}${order.status === 'cancelled' ? ' order-card--cancelled' : ''}`;
  card.onclick = (e) => {
    if (e.target.closest('button')) return;
    openDetails(order.id);
  };

  const payLabel = meta.paymentMethod === 'cash'
    ? (meta.cashChangeFrom > 0 ? `Наличные · с ${meta.cashChangeFrom.toLocaleString('ru-RU')}` : 'Наличные')
    : 'Kaspi';

  let actionButtons = '';
  if (order.status === 'new') {
    actionButtons = `
      <button type="button" class="btn btn-surface btn-sm" onclick="openCancelForOrder(${order.id})">Отмена</button>
      <button type="button" class="btn btn-green btn-sm" onclick="moveOrderStatus(${order.id}, 'ready')">Принять</button>
    `;
  } else if (order.status === 'ready') {
    actionButtons = `
      <button type="button" class="btn btn-surface btn-sm" onclick="printOrderReceipt(${order.id})">Чек</button>
      <button type="button" class="btn btn-accent btn-sm" onclick="moveOrderStatus(${order.id}, 'completed')">Завершить</button>
    `;
  } else {
    actionButtons = `
      <button type="button" class="btn btn-surface btn-sm" onclick="printOrderReceipt(${order.id})">Чек</button>
    `;
  }

  const itemsPreview = items.map((it) => `${it.quantity || 1}x ${it.name || 'Позиция'}`).join(', ');
  const addrDisplay = meta.deliveryType === 'pickup' ? 'Самовывоз' : (order.address || 'Адрес не указан');

  card.innerHTML = `
    <div class="card-top">
      <span class="order-id">#${esc(order.id)}</span>
      <span class="badge ${timerClass}">${esc(getRelativeTimeString(order.created_at))}</span>
    </div>
    <div class="card-badges">
      <span class="badge ${meta.deliveryType === 'pickup' ? 'badge--pickup' : 'badge--delivery'}">${meta.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка'}</span>
      <span class="badge ${meta.paymentMethod === 'cash' ? 'badge--cash' : 'badge--kaspi'}">${esc(payLabel)}</span>
      <span class="badge ${meta.paid ? 'badge--paid' : 'badge--unpaid'}">${meta.paid ? 'Оплачено' : 'Не оплачено'}</span>
      ${meta.isPreorder ? `<span class="badge badge--preorder">Предзаказ: ${esc(meta.timeLabel)}</span>` : ''}
      ${meta.source === 'phone' ? `<span class="badge badge--source">Телефон</span>` : ''}
    </div>
    <div class="card-customer">
      <span class="customer-name">${esc(order.name || 'Клиент')}</span>
      <span class="customer-phone">${esc(order.phone || '')}</span>
    </div>
    <div class="customer-address">${esc(addrDisplay)}${meta.cutlery ? ` · Приборы: ${meta.cutlery}` : ''}</div>
    ${meta.comment ? `<div class="card-comment">${esc(meta.comment)}</div>` : ''}
    ${order.status === 'cancelled' && meta.cancelReason ? `<div class="card-comment">Причина: ${esc(meta.cancelReason)}</div>` : ''}
    <div class="items-preview">${esc(itemsPreview || 'Без позиций')}</div>
    <div class="card-footer">
      <span class="order-total">${fmtCurrency(order.total)}</span>
      <div class="card-actions">${actionButtons}</div>
    </div>
  `;

  return card;
}

function renderBoard() {
  const listNew = document.getElementById('list-new');
  const listReady = document.getElementById('list-ready');
  const listCompleted = document.getElementById('list-completed');
  if (!listNew || !listReady || !listCompleted) return;

  listNew.innerHTML = '';
  listReady.innerHTML = '';
  listCompleted.innerHTML = '';

  const counts = { new: 0, ready: 0, completed: 0, cancelled: 0 };
  const sorted = [...orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  sorted.forEach((order) => {
    const st = order.status || 'new';
    if (st in counts) counts[st]++;
    const meta = extractOrderMeta(order);
    const items = parseOrderItems(order.items);
    if (!matchesFilterAndSearch(order, meta, items)) return;

    if (st === 'new') listNew.appendChild(createOrderCard(order));
    else if (st === 'ready') listReady.appendChild(createOrderCard(order));
    else if (st === col3Tab) listCompleted.appendChild(createOrderCard(order));
  });

  if (!listNew.children.length) listNew.innerHTML = '<div class="empty-state">Новых заказов пока нет</div>';
  if (!listReady.children.length) listReady.innerHTML = '<div class="empty-state">Нет заказов в работе</div>';
  if (!listCompleted.children.length) {
    listCompleted.innerHTML = `<div class="empty-state">${col3Tab === 'cancelled' ? 'Отменённых заказов нет' : 'Завершённых заказов нет'}</div>`;
  }

  document.getElementById('count-new').textContent = String(counts.new);
  document.getElementById('count-ready').textContent = String(counts.ready);
  document.getElementById('count-completed').textContent = String(counts.completed);
  document.getElementById('count-cancelled').textContent = String(counts.cancelled);
  updateAlarmBanner();
}

/* ---------- Order Mutations ---------- */
window.moveOrderStatus = async function(orderId, newStatus) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;
  const oldStatus = order.status;
  order.status = newStatus;
  if (newStatus !== 'new') mutedNewIds.add(orderId);

  renderBoard();
  updateStats();

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId);
    if (error) {
      order.status = oldStatus;
      renderBoard();
      updateStats();
      showToast(`Ошибка сохранения: ${error.message}`, 'error');
      return;
    }
    if (order.phone && (newStatus === 'ready' || newStatus === 'completed')) {
      fetch('/api/notify-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, phone: order.phone, status: newStatus }),
      }).catch(() => {});
    }
  } else {
    saveLocalOrders();
  }

  const labels = { ready: 'В работе', completed: 'Завершён', cancelled: 'Отменён', new: 'Новый' };
  showToast(`Заказ #${orderId}: ${labels[newStatus] || newStatus}`);
};

window.toggleCurrentOrderPaid = async function() {
  if (!currentModalOrderId) return;
  const order = orders.find((o) => o.id === currentModalOrderId);
  if (!order) return;
  const curMeta = extractOrderMeta(order);
  const nextPaid = !curMeta.paid;
  const updatedItems = buildItemsPayloadWithMeta(order, { paid: nextPaid });
  const prevItems = order.items;
  order.items = updatedItems;

  openDetails(order.id);
  renderBoard();
  updateStats();

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('orders')
      .update({ items: updatedItems })
      .eq('id', order.id);
    if (error) {
      order.items = prevItems;
      openDetails(order.id);
      renderBoard();
      updateStats();
      showToast(`Не удалось обновить оплату: ${error.message}`, 'error');
      return;
    }
  } else {
    saveLocalOrders();
  }
  showToast(nextPaid ? `Заказ #${order.id} отмечен как оплаченный` : `Отметка оплаты снята (#${order.id})`);
};

window.openCancelForOrder = function(orderId) {
  openDetails(orderId);
  showCancelPanel();
};

window.showCancelPanel = function() {
  const panel = document.getElementById('cancel-reason-panel');
  const inp = document.getElementById('cancel-reason-input');
  if (panel) panel.hidden = false;
  if (inp) {
    inp.value = '';
    inp.focus();
  }
};

window.hideCancelPanel = function() {
  const panel = document.getElementById('cancel-reason-panel');
  if (panel) panel.hidden = true;
};

window.confirmCancelOrder = async function() {
  if (!currentModalOrderId) return;
  const order = orders.find((o) => o.id === currentModalOrderId);
  if (!order) return;
  const reasonInput = document.getElementById('cancel-reason-input');
  const reason = (reasonInput?.value || '').trim() || 'Отменён кассиром';
  const prevStatus = order.status;
  const prevItems = order.items;
  const updatedItems = buildItemsPayloadWithMeta(order, { cancelReason: reason });

  order.status = 'cancelled';
  order.items = updatedItems;
  mutedNewIds.add(order.id);
  hideCancelPanel();
  document.getElementById('details-dialog')?.close();
  renderBoard();
  updateStats();

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('orders')
      .update({ status: 'cancelled', items: updatedItems })
      .eq('id', order.id);
    if (error) {
      order.status = prevStatus;
      order.items = prevItems;
      renderBoard();
      updateStats();
      showToast(`Ошибка отмены заказа: ${error.message}`, 'error');
      return;
    }
    if (order.phone) {
      fetch('/api/notify-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, phone: order.phone, status: 'cancelled', reason }),
      }).catch(() => {});
    }
  } else {
    saveLocalOrders();
  }
  showToast(`Заказ #${order.id} отменён`);
};

/* ---------- Details Modal ---------- */
window.openDetails = function(orderId) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;
  currentModalOrderId = orderId;
  const meta = extractOrderMeta(order);
  const items = parseOrderItems(order.items);

  document.getElementById('modal-order-id').textContent = String(orderId);
  document.getElementById('modal-order-meta').textContent =
    `${new Date(order.created_at).toLocaleString('ru-RU')} (${getRelativeTimeString(order.created_at)})`;

  const paidBtn = document.getElementById('modal-paid-toggle');
  if (paidBtn) {
    paidBtn.classList.toggle('is-paid', meta.paid);
    paidBtn.textContent = meta.paid ? 'Оплачено' : 'Ждёт оплату';
  }

  const badgesRow = document.getElementById('detail-badges-row');
  if (badgesRow) {
    const statusMap = { new: 'Новый', ready: 'В работе', completed: 'Завершён', cancelled: 'Отменён' };
    badgesRow.innerHTML = `
      <span class="badge ${meta.deliveryType === 'pickup' ? 'badge--pickup' : 'badge--delivery'}">${meta.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка'}</span>
      <span class="badge ${meta.paymentMethod === 'cash' ? 'badge--cash' : 'badge--kaspi'}">${meta.paymentMethod === 'cash' ? 'Наличные' : 'Kaspi Gold / Red'}</span>
      <span class="badge ${meta.isPreorder ? 'badge--preorder' : 'badge--timer'}">${esc(meta.timeLabel)}</span>
      <span class="badge badge--timer">${esc(statusMap[order.status] || order.status)}</span>
    `;
  }

  document.getElementById('detail-name').textContent = order.name || 'Клиент';
  const phoneEl = document.getElementById('detail-phone');
  phoneEl.textContent = order.phone || '-';
  phoneEl.onclick = () => copyToClipboard(order.phone || '', 'Телефон');

  const waLinkEl = document.getElementById('detail-wa-link');
  waLinkEl.href = waDirectUrl(order.phone);

  const addrText = meta.deliveryType === 'pickup' ? 'Самовывоз' : (order.address || '-');
  const addrEl = document.getElementById('detail-address');
  addrEl.textContent = addrText;
  addrEl.onclick = () => copyToClipboard(addrText, 'Адрес');

  document.getElementById('detail-payment').textContent = meta.paymentMethod === 'cash'
    ? (meta.cashChangeFrom > 0 ? `Наличные · сдача с ${fmtCurrency(meta.cashChangeFrom)}` : 'Наличные · без сдачи')
    : `Kaspi Gold / Red · ${meta.paid ? 'оплачено' : 'не оплачено'}`;

  document.getElementById('detail-time-cutlery').textContent =
    `${meta.timeLabel} · Приборы: ${meta.cutlery > 0 ? `${meta.cutlery} перс.` : 'не нужны'}`;

  const commentWrap = document.getElementById('detail-comment-wrap');
  const commentVal = document.getElementById('detail-comment');
  if (meta.comment) {
    commentWrap.hidden = false;
    commentVal.textContent = meta.comment;
  } else {
    commentWrap.hidden = true;
  }

  const cancelWrap = document.getElementById('detail-cancel-reason-wrap');
  const cancelVal = document.getElementById('detail-cancel-reason');
  if (order.status === 'cancelled' && meta.cancelReason) {
    cancelWrap.hidden = false;
    cancelVal.textContent = meta.cancelReason;
  } else {
    cancelWrap.hidden = true;
  }

  hideCancelPanel();

  const itemsListEl = document.getElementById('modal-items-list');
  itemsListEl.innerHTML = items.map((it) => `
    <div class="modal-item-row">
      <span><span class="item-quantity">${it.quantity || 1}x</span> ${esc(it.name || 'Позиция')}</span>
      <span class="item-price">${fmtCurrency((it.quantity || 1) * (it.price || 0))}</span>
    </div>
  `).join('');

  document.getElementById('modal-total-val').textContent = fmtCurrency(order.total);

  const footer = document.getElementById('modal-actions-container');
  const commonBtns = `
    <button type="button" class="btn btn-surface" onclick="printOrderReceipt(${order.id})">Печать чека (80 мм)</button>
    <button type="button" class="btn btn-surface" onclick="copyOrderForCourier(${order.id})">Копировать</button>
  `;
  if (order.status === 'new') {
    footer.innerHTML = `
      <button type="button" class="btn btn-danger" onclick="showCancelPanel()">Отменить</button>
      ${commonBtns}
      <button type="button" class="btn btn-green" onclick="acceptOrderFromModal(${order.id})">Принять в работу</button>
    `;
  } else if (order.status === 'ready') {
    footer.innerHTML = `
      <button type="button" class="btn btn-danger" onclick="showCancelPanel()">Отменить</button>
      ${commonBtns}
      <button type="button" class="btn btn-accent" onclick="completeOrderFromModal(${order.id})">Завершить заказ</button>
    `;
  } else {
    footer.innerHTML = `${commonBtns}<button type="button" class="btn btn-surface" onclick="document.getElementById('details-dialog').close()">Закрыть</button>`;
  }

  const dlg = document.getElementById('details-dialog');
  if (dlg && !dlg.open) dlg.showModal();
};

window.copyOrderForCourier = function(orderId) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;
  const meta = extractOrderMeta(order);
  const items = parseOrderItems(order.items);
  const payText = meta.paymentMethod === 'cash'
    ? (meta.cashChangeFrom > 0 ? `Наличные (сдача с ${meta.cashChangeFrom} ₸)` : 'Наличные')
    : `Kaspi (${meta.paid ? 'оплачено' : 'ожидает оплаты'})`;
  const text = [
    `SUSHI CITY — Заказ #${order.id}`,
    `Клиент: ${order.name} (${order.phone})`,
    `Получение: ${meta.deliveryType === 'pickup' ? 'Самовывоз' : order.address}`,
    `Оплата: ${payText}`,
    `Время: ${meta.timeLabel} · Приборы: ${meta.cutlery}`,
    meta.comment ? `Комментарий: ${meta.comment}` : '',
    'Состав:',
    ...items.map((it) => `- ${it.name} x${it.quantity || 1}`),
    `Итого: ${fmtCurrency(order.total)}`,
  ].filter(Boolean).join('\n');
  copyToClipboard(text, 'Чек заказа');
};

window.acceptOrderFromModal = function(orderId) {
  copyOrderForCourier(orderId);
  moveOrderStatus(orderId, 'ready');
  document.getElementById('details-dialog')?.close();
};

window.completeOrderFromModal = function(orderId) {
  moveOrderStatus(orderId, 'completed');
  document.getElementById('details-dialog')?.close();
};

/* ---------- 80mm Receipt Printing ---------- */
window.printOrderReceipt = function(orderId) {
  const order = orders.find((o) => o.id === orderId);
  const area = document.getElementById('print-receipt-area');
  if (!order || !area) return;

  const meta = extractOrderMeta(order);
  const items = parseOrderItems(order.items);
  const createdStr = new Date(order.created_at).toLocaleString('ru-RU');
  const payLine = meta.paymentMethod === 'cash'
    ? (meta.cashChangeFrom > 0 ? `Наличные (сдача с ${meta.cashChangeFrom} ₸)` : 'Наличные (без сдачи)')
    : `Kaspi (${meta.paid ? 'ОПЛАЧЕНО' : 'ОЖИДАЕТ ОПЛАТЫ'})`;

  const itemsRows = items.map((it) => `
    <div class="pr-row">
      <span>${esc(it.quantity || 1)}x ${esc(it.name)}</span>
      <span>${fmtCurrency((it.quantity || 1) * (it.price || 0))}</span>
    </div>
  `).join('');

  area.innerHTML = `
    <div class="pr-head">SUSHI CITY</div>
    <div class="pr-sub">Чек #${esc(order.id)} · ${esc(createdStr)}</div>
    <div class="pr-hr"></div>
    <div><span class="pr-bold">Клиент:</span> ${esc(order.name)}</div>
    <div><span class="pr-bold">Тел:</span> ${esc(order.phone)}</div>
    <div><span class="pr-bold">Получение:</span> ${esc(meta.deliveryType === 'pickup' ? 'Самовывоз' : order.address)}</div>
    <div><span class="pr-bold">Время:</span> ${esc(meta.timeLabel)}</div>
    <div><span class="pr-bold">Оплата:</span> ${esc(payLine)}</div>
    <div><span class="pr-bold">Приборы:</span> ${esc(meta.cutlery)} перс.</div>
    ${meta.comment ? `<div><span class="pr-bold">Комм.:</span> ${esc(meta.comment)}</div>` : ''}
    <div class="pr-hr"></div>
    ${itemsRows}
    <div class="pr-hr"></div>
    <div class="pr-total"><span>ИТОГО</span><span>${fmtCurrency(order.total)}</span></div>
    <div class="pr-cut">--- ЛИНИЯ ОТРЕЗА ДЛЯ КУХНИ ---</div>
    <div class="pr-head">КУХНЯ · #${esc(order.id)}</div>
    <div class="pr-sub">${esc(meta.deliveryType === 'pickup' ? 'САМОВЫВОЗ' : 'ДОСТАВКА')} · ${esc(meta.timeLabel)}</div>
    ${items.map((it) => `<div><span class="pr-bold">${esc(it.quantity || 1)}x</span> ${esc(it.name)}</div>`).join('')}
    <div style="margin-top:4px;"><span class="pr-bold">Приборы:</span> ${esc(meta.cutlery)} перс.</div>
    ${meta.comment ? `<div><span class="pr-bold">Комм.:</span> ${esc(meta.comment)}</div>` : ''}
  `;

  window.print();
};

/* ---------- Manual Phone Order Builder ---------- */
async function ensurePhoneMenuCatalog() {
  if (phoneMenuCatalog) return phoneMenuCatalog;
  try {
    const res = await fetch('/public/order/menu.json');
    const doc = await res.json();
    const list = [];
    const cats = [{ id: 'all', title: 'Все' }];
    (doc.categories || []).forEach((cat) => {
      cats.push({ id: cat.id, title: cat.title });
      (cat.items || []).forEach((it) => {
        if (Array.isArray(it.variants) && it.variants.length > 0) {
          it.variants.forEach((v, idx) => {
            list.push({
              uid: `${it.uid}@${idx}`,
              catId: cat.id,
              name: `${it.name} (${v.name})`,
              price: Number(v.price) || 0,
            });
          });
        } else {
          list.push({
            uid: it.uid,
            catId: cat.id,
            name: it.name,
            price: Number(it.price) || 0,
          });
        }
      });
    });
    phoneMenuCatalog = { cats, items: list };
  } catch {
    phoneMenuCatalog = {
      cats: [{ id: 'all', title: 'Все' }],
      items: [
        { uid: 'set-arigato', catId: 'sets', name: 'Аригато Сет', price: 9390 },
        { uid: 'cold-fila-light', catId: 'cold-rolls', name: 'Филадельфия Лайт', price: 2390 },
        { uid: 'pizza-pepperoni', catId: 'pizza', name: 'Пепперони (33 см)', price: 2290 },
      ],
    };
  }
  return phoneMenuCatalog;
}

function renderPhoneMenuGrid() {
  if (!phoneMenuCatalog) return;
  const q = (document.getElementById('phone-menu-search')?.value || '').trim().toLowerCase();
  const grid = document.getElementById('phone-menu-grid');
  if (!grid) return;
  const filtered = phoneMenuCatalog.items.filter((it) => {
    if (phoneSelectedCategory !== 'all' && it.catId !== phoneSelectedCategory) return false;
    if (q && !it.name.toLowerCase().includes(q)) return false;
    return true;
  });
  grid.innerHTML = filtered.slice(0, 60).map((it) => `
    <button type="button" class="phone-item-btn" data-po-add="${esc(it.uid)}">
      <span class="phone-item-btn__name">${esc(it.name)}</span>
      <span class="phone-item-btn__price">${fmtCurrency(it.price)}</span>
    </button>
  `).join('') || '<div class="empty-state">Ничего не найдено</div>';
}

function renderPhoneCart() {
  const box = document.getElementById('phone-cart-list');
  const sumEl = document.getElementById('phone-cart-sum');
  if (!box || !sumEl || !phoneMenuCatalog) return;
  const map = new Map(phoneMenuCatalog.items.map((it) => [it.uid, it]));
  const entries = Object.entries(phoneCart).filter(([id, qty]) => qty > 0 && map.has(id));
  if (!entries.length) {
    box.innerHTML = '<div class="empty-state">Выберите блюда слева</div>';
    sumEl.textContent = '0 ₸';
    return;
  }
  let total = 0;
  box.innerHTML = entries.map(([id, qty]) => {
    const it = map.get(id);
    const sub = it.price * qty;
    total += sub;
    return `
      <div class="phone-cart-row">
        <span>${esc(it.name)}</span>
        <div class="phone-qty-ctl">
          <button type="button" data-po-delta="-1" data-po-id="${esc(id)}">-</button>
          <span>${qty}</span>
          <button type="button" data-po-delta="1" data-po-id="${esc(id)}">+</button>
          <span style="min-width:60px;text-align:right;font-weight:700;">${fmtCurrency(sub)}</span>
        </div>
      </div>
    `;
  }).join('');
  sumEl.textContent = fmtCurrency(total);
}

window.openPhoneOrderDialog = async function() {
  await ensurePhoneMenuCatalog();
  phoneSelectedCategory = 'all';
  phoneCart = {};
  phoneDeliveryType = 'delivery';
  phonePayMethod = 'kaspi';

  document.getElementById('phone-order-form')?.reset();
  document.getElementById('po-cutlery').value = '2';
  document.getElementById('po-time').value = 'Как можно скорее';
  document.getElementById('po-in-work').checked = true;
  document.getElementById('po-address-block').hidden = false;
  document.getElementById('po-cash-block').hidden = true;
  document.querySelectorAll('[data-po-delivery]').forEach((b) => b.classList.toggle('is-active', b.dataset.poDelivery === 'delivery'));
  document.querySelectorAll('[data-po-pay]').forEach((b) => b.classList.toggle('is-active', b.dataset.poPay === 'kaspi'));

  const catsEl = document.getElementById('phone-menu-cats');
  if (catsEl && phoneMenuCatalog) {
    catsEl.innerHTML = phoneMenuCatalog.cats.map((c) => `
      <button type="button" class="phone-cat-pill${c.id === 'all' ? ' is-active' : ''}" data-po-cat="${esc(c.id)}">${esc(c.title)}</button>
    `).join('');
  }
  renderPhoneMenuGrid();
  renderPhoneCart();
  document.getElementById('phone-order-dialog')?.showModal();
};

async function submitPhoneOrder(e) {
  e.preventDefault();
  if (!phoneMenuCatalog) return;
  const map = new Map(phoneMenuCatalog.items.map((it) => [it.uid, it]));
  const items = Object.entries(phoneCart)
    .filter(([id, qty]) => qty > 0 && map.has(id))
    .map(([id, qty]) => {
      const it = map.get(id);
      return { id, name: it.name, quantity: qty, price: it.price };
    });

  if (!items.length) {
    showToast('Добавьте хотя бы одно блюдо в заказ', 'error');
    return;
  }

  const name = (document.getElementById('po-name')?.value || '').trim();
  const phoneRaw = (document.getElementById('po-phone')?.value || '').trim();
  const phone = formatKzPhone(phoneRaw) || phoneRaw;
  const street = (document.getElementById('po-address')?.value || '').trim();
  const entrance = (document.getElementById('po-entrance')?.value || '').trim();
  const floor = (document.getElementById('po-floor')?.value || '').trim();
  const apt = (document.getElementById('po-apt')?.value || '').trim();
  const intercom = (document.getElementById('po-intercom')?.value || '').trim();

  if (!name || normalizeKzDigits(phone).length < 11) {
    showToast('Укажите имя клиента и корректный телефон +7', 'error');
    return;
  }
  if (phoneDeliveryType === 'delivery' && !street) {
    showToast('Укажите улицу и номер дома для доставки', 'error');
    return;
  }

  const addrParts = [street];
  if (entrance) addrParts.push(`под. ${entrance}`);
  if (floor) addrParts.push(`эт. ${floor}`);
  if (apt) addrParts.push(`кв. ${apt}`);
  if (intercom) addrParts.push(`дом. ${intercom}`);
  const formattedAddress = phoneDeliveryType === 'pickup' ? 'Самовывоз' : addrParts.join(', ');

  const total = items.reduce((s, it) => s + it.price * it.quantity, 0);
  const cutlery = Math.max(0, Number(document.getElementById('po-cutlery')?.value) || 0);
  const timeLabel = (document.getElementById('po-time')?.value || '').trim() || 'Как можно скорее';
  const comment = (document.getElementById('po-comment')?.value || '').trim();
  const cashChangeFrom = phonePayMethod === 'cash'
    ? (Number(String(document.getElementById('po-cash-change')?.value || '').replace(/\D/g, '')) || 0)
    : 0;
  const paid = Boolean(document.getElementById('po-paid')?.checked);
  const status = document.getElementById('po-in-work')?.checked ? 'ready' : 'new';

  const meta = {
    __meta: true,
    deliveryType: phoneDeliveryType,
    addressParts: { street, entrance, floor, apt, intercom },
    paymentMethod: phonePayMethod,
    cashChangeFrom,
    paid,
    cutlery,
    timeLabel,
    isPreorder: timeLabel.toLowerCase() !== 'как можно скорее',
    comment,
    source: 'phone',
    cancelReason: '',
  };

  const payload = {
    name,
    phone,
    address: formattedAddress,
    items: [...items, meta],
    total,
    status,
    created_at: new Date().toISOString(),
  };

  if (supabaseClient) {
    const insertPayload = { name, phone, address: formattedAddress, items: payload.items, total, status };
    const { data, error } = await supabaseClient.from('orders').insert([insertPayload]).select();
    if (!error && data && data[0]) {
      orders.unshift(data[0]);
    } else {
      const nextId = orders.reduce((m, o) => Math.max(m, Number(o.id) || 0), 999) + 1;
      orders.unshift({ id: nextId, ...payload });
    }
  } else {
    const nextId = orders.reduce((m, o) => Math.max(m, Number(o.id) || 0), 999) + 1;
    orders.unshift({ id: nextId, ...payload });
    saveLocalOrders();
  }

  reconcileNewOrderIds(status === 'new');
  renderBoard();
  updateStats();
  document.getElementById('phone-order-dialog')?.close();
  showToast('Заказ по телефону оформлен');
}

/* ---------- Mock Order & AI Simulator & WhatsApp Operator ---------- */
window.generateMockOrder = async function() {
  if (supabaseClient && !window.confirm('Создать тестовый заказ в реальной базе Supabase?')) {
    return;
  }
  const samples = [
    {
      name: 'Алия Серикова',
      phone: '+7 (702) 888-99-22',
      deliveryType: 'delivery',
      address: 'пр. Абая, 150, под. 2, эт. 5, кв. 45',
      payMethod: 'kaspi',
      paid: true,
      cashChangeFrom: 0,
      timeLabel: 'Как можно скорее',
      isPreorder: false,
      comment: 'Код домофона 45#',
      items: [
        { id: 'set-arigato', name: 'Аригато Сет', quantity: 1, price: 9390 },
        { id: 'drink-soda@1', name: 'Кола / Спрайт / Фанта / Фьюсти (Кола 1 л)', quantity: 1, price: 700 },
      ],
    },
    {
      name: 'Даурен Нурланов',
      phone: '+7 (705) 333-11-44',
      deliveryType: 'pickup',
      address: 'Самовывоз',
      payMethod: 'cash',
      paid: false,
      cashChangeFrom: 10000,
      timeLabel: 'Сегодня к 19:30',
      isPreorder: true,
      comment: 'Заберу ровно к половине восьмого',
      items: [
        { id: 'cold-fila-light', name: 'Филадельфия Лайт', quantity: 2, price: 2390 },
        { id: 'combo-classic-burger', name: 'Чизбургер Классик комбо', quantity: 1, price: 3190 },
      ],
    },
  ];
  const pick = samples[Math.floor(Math.random() * samples.length)];
  const total = pick.items.reduce((s, it) => s + it.price * it.quantity, 0);
  const meta = {
    __meta: true,
    deliveryType: pick.deliveryType,
    addressParts: { street: pick.address, entrance: '', floor: '', apt: '', intercom: '' },
    paymentMethod: pick.payMethod,
    cashChangeFrom: pick.cashChangeFrom,
    paid: pick.paid,
    cutlery: 2,
    timeLabel: pick.timeLabel,
    isPreorder: pick.isPreorder,
    comment: pick.comment,
    source: 'site',
    cancelReason: '',
  };
  const newOrder = {
    name: pick.name,
    phone: pick.phone,
    address: pick.address,
    items: [...pick.items, meta],
    total,
    status: 'new',
    created_at: new Date().toISOString(),
  };

  if (supabaseClient) {
    const { data, error } = await supabaseClient.from('orders').insert([newOrder]).select();
    if (!error && data && data[0]) {
      orders.unshift(data[0]);
      reconcileNewOrderIds(true);
      renderBoard();
      updateStats();
      return;
    }
  }
  const nextId = orders.reduce((m, o) => Math.max(m, Number(o.id) || 0), 999) + 1;
  orders.unshift({ id: nextId, ...newOrder });
  saveLocalOrders();
  reconcileNewOrderIds(true);
  renderBoard();
  updateStats();
};

const modalChatPhone = '+77071234567';
window.openChatModal = function() {
  document.getElementById('chat-dialog')?.showModal();
  document.getElementById('chat-modal-input')?.focus();
};

window.sendModalChatMessage = async function() {
  const input = document.getElementById('chat-modal-input');
  const box = document.getElementById('modal-chat-box');
  if (!input || !box) return;
  const text = input.value.trim();
  if (!text) return;

  const userDiv = document.createElement('div');
  userDiv.className = 'wa-msg wa-msg--bot';
  userDiv.innerHTML = `<b>Вы:</b> ${esc(text)}`;
  box.appendChild(userDiv);
  input.value = '';
  box.scrollTop = box.scrollHeight;

  const loadingDiv = document.createElement('div');
  loadingDiv.className = 'wa-msg wa-msg--user';
  loadingDiv.textContent = 'ИИ печатает...';
  box.appendChild(loadingDiv);
  box.scrollTop = box.scrollHeight;

  try {
    const res = await fetch('/api/test-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: modalChatPhone, message: text }),
    });
    const data = await res.json();
    loadingDiv.remove();
    const botDiv = document.createElement('div');
    botDiv.className = 'wa-msg wa-msg--user';
    if (data.reply) {
      botDiv.innerHTML = `<b>SUSHI CITY AI:</b> ${esc(data.reply)}`;
      if (data.orderCreated && supabaseClient) loadRealOrders(true);
      if (data.requiresHuman) {
        playBellSound();
        showToast('Клиент в WhatsApp просит оператора', 'error');
      }
    } else {
      botDiv.textContent = `Ошибка: ${data.error || 'Нет ответа от ИИ'}`;
    }
    box.appendChild(botDiv);
  } catch (err) {
    loadingDiv.remove();
    const errDiv = document.createElement('div');
    errDiv.className = 'wa-msg wa-msg--user';
    errDiv.textContent = `Ошибка соединения: ${err.message}`;
    box.appendChild(errDiv);
  }
  box.scrollTop = box.scrollHeight;
};

window.sendSimulatedKaspiReceipt = function() {
  const input = document.getElementById('chat-modal-input');
  if (!input) return;
  input.value = 'Вот чек об оплате Kaspi';
  sendModalChatMessage();
};

window.sendSimulatedVoiceNote = function() {
  const input = document.getElementById('chat-modal-input');
  if (!input) return;
  input.value = 'Салеметсизбе! Аригато сет и Филадельфия Лайт, адрес Абая 150 кв 12';
  sendModalChatMessage();
};

window.sendSimulatedHumanRequest = function() {
  const input = document.getElementById('chat-modal-input');
  if (!input) return;
  input.value = 'Позовите оператора, есть вопрос по заказу';
  sendModalChatMessage();
};

/* ---------- WhatsApp Operator Modal ---------- */
window.openWhatsAppChatsModal = function() {
  document.getElementById('whatsapp-chats-dialog')?.showModal();
  loadWhatsAppConversations();
};

async function loadWhatsAppConversations() {
  const threadsBox = document.getElementById('whatsapp-threads-list');
  if (!threadsBox) return;
  if (!supabaseClient) {
    threadsBox.innerHTML = '<div class="empty-state">БД не подключена. Переписка доступна в онлайн-режиме Supabase.</div>';
    return;
  }

  try {
    const { data: convs, error } = await supabaseClient
      .from('conversations')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) {
      threadsBox.innerHTML = `<div class="empty-state">Ошибка: ${esc(error.message)}</div>`;
      return;
    }

    conversationsList = convs || [];
    const attentionCount = conversationsList.filter((c) => c.requires_human || c.is_human_takeover).length;
    const badge = document.getElementById('whatsapp-unread-badge');
    if (badge) {
      badge.textContent = String(attentionCount);
      badge.hidden = attentionCount === 0;
    }

    if (!conversationsList.length) {
      threadsBox.innerHTML = '<div class="empty-state">Нет активных диалогов</div>';
      return;
    }

    threadsBox.innerHTML = conversationsList.map((c) => {
      const msgs = c.messages || [];
      const lastMsg = msgs.length ? msgs[msgs.length - 1].content : '';
      const isSelected = c.phone === currentSelectedPhone;
      const needsHuman = c.requires_human || c.is_human_takeover;
      return `
        <div class="wa-thread-item${isSelected ? ' is-active' : ''}" onclick="selectWhatsAppThread('${esc(c.phone)}')">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px;">
            <strong style="font-size:0.86rem;">${esc(c.phone)}</strong>
            <span class="badge ${needsHuman ? 'badge--unpaid' : 'badge--paid'}">${needsHuman ? 'Оператор' : 'ИИ Бот'}</span>
          </div>
          <div style="font-size:0.78rem;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${esc(lastMsg || 'Диалог начат')}
          </div>
        </div>
      `;
    }).join('');

    if (currentSelectedPhone) selectWhatsAppThread(currentSelectedPhone);
    else selectWhatsAppThread(conversationsList[0].phone);
  } catch (err) {
    threadsBox.innerHTML = `<div class="empty-state">Ошибка: ${esc(err.message)}</div>`;
  }
}

window.selectWhatsAppThread = function(phone) {
  currentSelectedPhone = phone;
  const c = conversationsList.find((it) => it.phone === phone);
  const detailBox = document.getElementById('whatsapp-chat-detail');
  if (!detailBox || !c) return;

  const messages = c.messages || [];
  const isHumanActive = Boolean(c.is_human_takeover);

  detailBox.innerHTML = `
    <div class="wa-detail-head">
      <div>
        <strong style="font-size:0.96rem;">${esc(c.phone)}</strong>
        <div class="dialog-subtitle">${isHumanActive ? 'Ручное управление кассира' : 'Отвечает ИИ-консультант'}</div>
      </div>
      <div>
        ${isHumanActive
          ? `<button type="button" class="btn btn-green btn-sm" onclick="resumeAiInThread('${esc(c.phone)}')">Включить ИИ</button>`
          : `<button type="button" class="btn btn-surface btn-sm" onclick="takeoverThread('${esc(c.phone)}')">Перехватить диалог</button>`}
      </div>
    </div>
    <div id="cashier-chat-history" class="wa-history">
      ${messages.length
        ? messages.map((m) => `
          <div class="wa-msg ${m.role === 'user' ? 'wa-msg--user' : 'wa-msg--bot'}">
            <b>${m.role === 'user' ? 'Клиент' : 'Оператор'}:</b> ${esc(m.content)}
          </div>
        `).join('')
        : '<div class="empty-state">Сообщений нет</div>'}
    </div>
    <div class="wa-reply-bar">
      <input type="text" id="cashier-reply-input" class="crm-input" placeholder="Ответ клиенту..." onkeypress="if(event.key==='Enter') sendCashierReplyToWhatsApp('${esc(c.phone)}')" />
      <button type="button" class="btn btn-accent" onclick="sendCashierReplyToWhatsApp('${esc(c.phone)}')">Отправить</button>
    </div>
  `;

  const historyBox = document.getElementById('cashier-chat-history');
  if (historyBox) historyBox.scrollTop = historyBox.scrollHeight;
};

window.takeoverThread = async function(phone) {
  if (!supabaseClient) return;
  await supabaseClient.from('conversations').update({ is_human_takeover: true, requires_human: true }).eq('phone', phone);
  showToast('Управление чатом передано кассиру');
  loadWhatsAppConversations();
};

window.resumeAiInThread = async function(phone) {
  if (!supabaseClient) return;
  await supabaseClient.from('conversations').update({ is_human_takeover: false, requires_human: false }).eq('phone', phone);
  showToast('ИИ-бот возобновил ответы');
  loadWhatsAppConversations();
};

window.sendCashierReplyToWhatsApp = async function(phone) {
  const input = document.getElementById('cashier-reply-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  const c = conversationsList.find((it) => it.phone === phone);
  if (!c || !supabaseClient) return;

  let waSent = false;
  try {
    const waRes = await fetch('/api/send-whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, message: text }),
    });
    const waData = await waRes.json();
    waSent = Boolean(waData && waData.sent);
  } catch {}

  const updatedMessages = [...(c.messages || []), { role: 'assistant', content: text }];
  await supabaseClient.from('conversations').update({
    messages: updatedMessages,
    is_human_takeover: true,
    requires_human: false,
    updated_at: new Date().toISOString(),
  }).eq('phone', phone);

  input.value = '';
  showToast(
    waSent ? `Ответ отправлен в WhatsApp (${phone})` : `Сохранено в CRM, но не отправлено в WhatsApp (${phone})`,
    waSent ? 'success' : 'error'
  );
  loadWhatsAppConversations();
};

/* ---------- Clock & Dialog / Popover Fallbacks ---------- */
function startClock() {
  const el = document.getElementById('current-time');
  if (!el) return;
  const tick = () => {
    el.textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };
  tick();
  setInterval(tick, 1000);
}

function setupNativeUiFallbacks() {
  // Fallback for browsers without <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let downOutside = false;
      dlg.addEventListener('pointerdown', (e) => { downOutside = isOutside(e, dlg); });
      dlg.addEventListener('pointerup', (e) => { if (downOutside && isOutside(e, dlg)) dlg.close(); });
    });
  }

  // Fallback for Invoker Commands (`command="close"`) on older browsers
  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button[command="close"][commandfor]');
      if (!btn) return;
      document.getElementById(btn.getAttribute('commandfor'))?.close();
    });
  }

  // Fallback for Popover API
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    const toolsBtn = document.getElementById('btn-tools-menu');
    const pop = document.getElementById('tools-popover');
    if (toolsBtn && pop) {
      toolsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pop.classList.toggle(':popover-open');
      });
      document.addEventListener('click', () => pop.classList.remove(':popover-open'));
    }
  }
}

/* ---------- PIN Lock Guard & Service Worker ---------- */
async function initPinGuard() {
  const dlg = document.getElementById('pin-dialog');
  const form = document.getElementById('pin-form');
  const inp = document.getElementById('pin-input');
  const errEl = document.getElementById('pin-error');
  if (!dlg || !form || !inp) return;

  try {
    if (sessionStorage.getItem('sushicity_pin_ok') === '1') return;
    const res = await fetch('/api/verify-pin');
    if (!res.ok) return;
    const cfg = await res.json();
    if (!cfg || !cfg.required) return;

    dlg.addEventListener('cancel', (e) => e.preventDefault());
    dlg.showModal();
    inp.focus();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errEl) errEl.hidden = true;
      const pinVal = inp.value.trim();
      try {
        const vr = await fetch('/api/verify-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: pinVal }),
        });
        const data = await vr.json();
        if (vr.ok && data.ok) {
          try { sessionStorage.setItem('sushicity_pin_ok', '1'); } catch {}
          dlg.close();
          showToast('Вход выполнен');
        } else if (errEl) {
          errEl.textContent = data.error || 'Неверный PIN-код';
          errEl.hidden = false;
          inp.select();
        }
      } catch {
        if (errEl) {
          errEl.textContent = 'Ошибка соединения с сервером';
          errEl.hidden = false;
        }
      }
    });
  } catch {}
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  applyThemeUI();
  updateSoundButtonUI();
  updateAudioUnlockBanner();
  startClock();
  setupNativeUiFallbacks();
  initPinGuard();

  document.getElementById('btn-unlock-audio')?.addEventListener('click', () => {
    unlockAudioContext(true);
    showToast('Звук смены активирован');
  });
  document.addEventListener('pointerdown', () => {
    if (soundEnabled && !audioUnlocked) unlockAudioContext(false);
  }, { once: true, passive: true });

  document.getElementById('btn-new-phone-order')?.addEventListener('click', openPhoneOrderDialog);
  document.getElementById('btn-wa-chats')?.addEventListener('click', openWhatsAppChatsModal);
  document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTheme);

  document.getElementById('btn-sound-toggle')?.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem(SOUND_STORAGE_KEY, soundEnabled ? 'on' : 'off'); } catch {}
    updateSoundButtonUI();
    showToast(soundEnabled ? 'Звуковые уведомления включены' : 'Звуковые уведомления отключены');
  });

  document.getElementById('btn-mute-alarm')?.addEventListener('click', () => {
    orders.filter((o) => o.status === 'new').forEach((o) => mutedNewIds.add(o.id));
    updateAlarmBanner();
    showToast('Звук приглушён для текущих новых заказов');
  });

  // Tools menu actions
  const closeTools = () => {
    const pop = document.getElementById('tools-popover');
    try { if (pop?.matches(':popover-open')) pop.hidePopover(); } catch {}
    pop?.classList.remove(':popover-open');
  };
  document.getElementById('tool-mock-order')?.addEventListener('click', () => { closeTools(); generateMockOrder(); });
  document.getElementById('tool-test-sound')?.addEventListener('click', () => { closeTools(); playBellSound(); showToast('Тестовый сигнал воспроизведён'); });
  document.getElementById('tool-ai-chat')?.addEventListener('click', () => { closeTools(); openChatModal(); });
  document.getElementById('tool-clear-local')?.addEventListener('click', () => {
    closeTools();
    try { localStorage.removeItem(ORDERS_STORAGE_KEY); } catch {}
    if (!supabaseClient) {
      orders = [];
      renderBoard();
      updateStats();
    }
    showToast('Локальный кэш заказов очищен');
  });

  // Search & Filter Pills
  document.getElementById('order-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    renderBoard();
  });

  document.querySelectorAll('.filter-pill[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter || 'all';
      document.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderBoard();
    });
  });

  document.querySelectorAll('.col-tab[data-col3-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      col3Tab = tab.dataset.col3Tab || 'completed';
      document.querySelectorAll('.col-tab').forEach((t) => {
        const act = t === tab;
        t.classList.toggle('is-active', act);
        t.setAttribute('aria-selected', act ? 'true' : 'false');
      });
      renderBoard();
    });
  });

  // Cancel reason quick presets
  document.addEventListener('click', (e) => {
    const preset = e.target.closest('[data-cancel-preset]');
    if (!preset) return;
    const inp = document.getElementById('cancel-reason-input');
    if (inp) inp.value = preset.dataset.cancelPreset || '';
  });

  // Phone order builder events
  document.getElementById('phone-menu-search')?.addEventListener('input', renderPhoneMenuGrid);
  document.getElementById('po-phone')?.addEventListener('input', (e) => {
    const f = formatKzPhone(e.target.value);
    if (f && e.target.value !== f) e.target.value = f;
  });

  document.getElementById('phone-order-dialog')?.addEventListener('click', (e) => {
    const catBtn = e.target.closest('[data-po-cat]');
    if (catBtn) {
      phoneSelectedCategory = catBtn.dataset.poCat || 'all';
      document.querySelectorAll('[data-po-cat]').forEach((b) => b.classList.toggle('is-active', b === catBtn));
      renderPhoneMenuGrid();
      return;
    }
    const addBtn = e.target.closest('[data-po-add]');
    if (addBtn) {
      const uid = addBtn.dataset.poAdd;
      phoneCart[uid] = (phoneCart[uid] || 0) + 1;
      renderPhoneCart();
      return;
    }
    const deltaBtn = e.target.closest('[data-po-delta]');
    if (deltaBtn) {
      const id = deltaBtn.dataset.poId;
      const d = Number(deltaBtn.dataset.poDelta) || 0;
      phoneCart[id] = Math.max(0, (phoneCart[id] || 0) + d);
      renderPhoneCart();
      return;
    }
    const delivBtn = e.target.closest('[data-po-delivery]');
    if (delivBtn) {
      phoneDeliveryType = delivBtn.dataset.poDelivery === 'pickup' ? 'pickup' : 'delivery';
      document.querySelectorAll('[data-po-delivery]').forEach((b) => b.classList.toggle('is-active', b === delivBtn));
      document.getElementById('po-address-block').hidden = phoneDeliveryType === 'pickup';
      return;
    }
    const payBtn = e.target.closest('[data-po-pay]');
    if (payBtn) {
      phonePayMethod = payBtn.dataset.poPay === 'cash' ? 'cash' : 'kaspi';
      document.querySelectorAll('[data-po-pay]').forEach((b) => b.classList.toggle('is-active', b === payBtn));
      document.getElementById('po-cash-block').hidden = phonePayMethod !== 'cash';
    }
  });

  document.getElementById('phone-order-form')?.addEventListener('submit', submitPhoneOrder);

  // Instant same-origin sync from /order.html via BroadcastChannel & StorageEvent
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel('sushicity_orders');
      ch.addEventListener('message', (e) => {
        const incoming = e.data?.order;
        if (e.data?.type === 'NEW_ORDER' && incoming && !orders.some((o) => o.id === incoming.id)) {
          orders.unshift(incoming);
          if (!supabaseClient) saveLocalOrders();
          reconcileNewOrderIds(true);
          renderBoard();
          updateStats();
        }
      });
    }
  } catch {}

  window.addEventListener('storage', (e) => {
    if (e.key === THEME_STORAGE_KEY) {
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta && (e.newValue === 'light' || e.newValue === 'dark')) {
        meta.content = e.newValue;
        applyThemeUI();
      }
    }
    if (e.key === ORDERS_STORAGE_KEY && !supabaseClient) {
      loadLocalOrders();
      reconcileNewOrderIds(true);
      renderBoard();
      updateStats();
    }
  });

  initSupabase();
  startAlarmLoop();

  // Refresh timers cleanly every 30s without disrupting active typing
  setInterval(() => {
    const activeEl = document.activeElement;
    if (!activeEl || activeEl.id !== 'order-search') renderBoard();
  }, 30000);

  setInterval(() => {
    if (document.getElementById('whatsapp-chats-dialog')?.open) {
      loadWhatsAppConversations();
    }
  }, 10000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/crm/sw.js').catch(() => {});
    });
  }
});
