/* =========================================================================
   SUSHI CITY — Cashier Incoming-Orders Dashboard (app.js)
   ========================================================================= */

const THEME_STORAGE_KEY = 'sushicity-cashier-theme';
const ORDERS_STORAGE_KEY = 'noricrm_orders';
const SOUND_STORAGE_KEY = 'sushicity-cashier-sound';
const JINGLE_STORAGE_KEY = 'sushicity-cashier-jingle';

let supabaseClient = null;
let audioCtx = null;
let audioUnlocked = false;
let soundEnabled = true;
let jingleMode = 'ringtone';
try {
  if (localStorage.getItem(SOUND_STORAGE_KEY) === 'off') soundEnabled = false;
} catch {}

let orders = [];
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
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration);
}

function getGoatWaveshaperCurve() {
  const samples = 256;
  const curve = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * 2.6);
  }
  return curve;
}

function playGoatScreamJingle(now) {
  const duration = 1.26;
  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const subGain = audioCtx.createGain();
  const lfo = audioCtx.createOscillator();
  const lfoPitchGain = audioCtx.createGain();
  const lfoFilterGain = audioCtx.createGain();
  const shaper = audioCtx.createWaveShaper();
  const formant = audioCtx.createBiquadFilter();
  const wetGain = audioCtx.createGain();
  const dryGain = audioCtx.createGain();
  const masterGain = audioCtx.createGain();

  osc1.type = 'sawtooth';
  osc2.type = 'square';
  subGain.gain.value = 0.34;

  // Thor 4 screaming goat pitch contour: sharp jump up -> frantic high bleat -> drop
  const setContour = (param) => {
    param.setValueAtTime(380, now);
    param.exponentialRampToValueAtTime(685, now + 0.06);
    param.setValueAtTime(685, now + 0.28);
    param.linearRampToValueAtTime(610, now + 0.86);
    param.exponentialRampToValueAtTime(310, now + duration);
  };
  setContour(osc1.frequency);
  setContour(osc2.frequency);
  osc2.detune.setValueAtTime(14, now);

  // Rapid 16.5 Hz goat bleat vibrato on pitch + nasal formant
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(16.5, now);
  lfoPitchGain.gain.setValueAtTime(52, now);
  lfoFilterGain.gain.setValueAtTime(340, now);

  lfo.connect(lfoPitchGain);
  lfoPitchGain.connect(osc1.frequency);
  lfoPitchGain.connect(osc2.frequency);

  shaper.curve = getGoatWaveshaperCurve();
  formant.type = 'bandpass';
  formant.frequency.setValueAtTime(1220, now);
  formant.Q.setValueAtTime(2.1, now);
  lfo.connect(lfoFilterGain);
  lfoFilterGain.connect(formant.frequency);

  wetGain.gain.value = 0.85;
  dryGain.gain.value = 0.24;

  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.exponentialRampToValueAtTime(0.55, now + 0.025);
  masterGain.gain.setValueAtTime(0.52, now + 0.88);
  masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc1.connect(shaper);
  osc2.connect(subGain);
  subGain.connect(shaper);

  shaper.connect(formant);
  formant.connect(wetGain);
  shaper.connect(dryGain);
  wetGain.connect(masterGain);
  dryGain.connect(masterGain);
  masterGain.connect(audioCtx.destination);

  lfo.start(now);
  osc1.start(now);
  osc2.start(now);
  lfo.stop(now + duration);
  osc1.stop(now + duration);
  osc2.stop(now + duration);
}

function playWoltJingle(now) {
  // Long, loud, clean 3.6s POS order ringtone (3 bright chime phrases)
  const phrase = [
    { f: 783.99, t: 0.00, d: 0.22, v: 0.44 },
    { f: 1046.50, t: 0.14, d: 0.24, v: 0.48 },
    { f: 1318.51, t: 0.28, d: 0.26, v: 0.50 },
    { f: 1567.98, t: 0.42, d: 0.52, v: 0.54 },
  ];
  const offsets = [0, 1.15, 2.30];
  offsets.forEach((off, idx) => {
    phrase.forEach((n) => {
      const t = now + off + n.t;
      playToneSegment(n.f, t, n.d, n.v, 'sine');
      playToneSegment(n.f * 2, t, n.d * 0.72, n.v * 0.2, 'triangle');
    });
    if (idx === 2) {
      // Crisp final resolution chime
      playToneSegment(2093.00, now + off + 0.62, 0.65, 0.45, 'sine');
      playToneSegment(1567.98, now + off + 0.62, 0.65, 0.32, 'triangle');
    }
  });
}

function playSelectedJingle() {
  const now = audioCtx.currentTime;
  playWoltJingle(now);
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
      playSelectedJingle();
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
    playSelectedJingle();
  } catch {}
}

function updateJingleButtonUI() {
  const lbl = document.getElementById('jingle-toggle-label');
  if (!lbl) return;
  lbl.textContent = jingleMode === 'wolt' ? 'Сигнал: Вольт' : 'Сигнал: Козёл';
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

function getCurrentShiftStart() {
  const d = new Date();
  if (d.getHours() < 6) {
    d.setDate(d.getDate() - 1);
  }
  d.setHours(6, 0, 0, 0);
  return d;
}

function isInCurrentShift(createdAt) {
  if (!createdAt) return true;
  const t = new Date(createdAt).getTime();
  if (!Number.isFinite(t)) return true;
  return t >= getCurrentShiftStart().getTime();
}

function getShiftOrders() {
  return orders.filter((o) => o && isInCurrentShift(o.created_at));
}

function normalizeWaPhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('8')) digits = '7' + digits.slice(1);
  else if (digits.length === 10 && digits.startsWith('7')) digits = '7' + digits;
  return digits;
}

window.sendWaStatusFromCard = async function(orderId, stage) {
  const order = orders.find((o) => o.id === orderId);
  if (!order || !order.phone) {
    showToast('У заказа не указан телефон', 'error');
    return;
  }
  const digits = normalizeWaPhone(order.phone);
  if (!digits) {
    showToast('Некорректный номер телефона', 'error');
    return;
  }

  let msg = '';
  if (stage === 'accepted') {
    msg = `Здравствуйте! Ваш заказ #${order.id} принят в работу. SUSHI CITY`;
  } else if (stage === 'cooked') {
    msg = `Ваш заказ #${order.id} готов. SUSHI CITY`;
  } else if (stage === 'delivering') {
    msg = `Ваш заказ #${order.id} передан курьеру и уже доставляется. SUSHI CITY`;
  } else {
    msg = `Статус вашего заказа #${order.id} обновлён. SUSHI CITY`;
  }

  // 1. Try silent server-side WhatsApp send first (Green-API or Meta Cloud API — no app switch!)
  let sentInBackground = false;
  try {
    const res = await fetch('/api/notify-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: order.id, phone: order.phone, status: stage }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data && data.sent) {
      sentInBackground = true;
      showToast('Статус отправлен в WhatsApp', 'success');
    }
  } catch {}

  // 2. Fallback to installed WhatsApp Business app on tablet if background gateway is not configured
  if (!sentInBackground) {
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener');
  }

  // Mark stage as sent in order metadata so cashier sees what was already sent
  const curMeta = extractOrderMeta(order);
  const waSent = { ...(curMeta.waSent || {}), [stage]: true };
  const updatedItems = buildItemsPayloadWithMeta(order, { waSent });
  order.items = updatedItems;
  renderBoard();

  if (supabaseClient) {
    supabaseClient.from('orders').update({ items: updatedItems }).eq('id', order.id).then(() => {});
  } else {
    saveLocalOrders();
  }
};

function reconcileNewOrderIds(triggerSound = true) {
  const shiftOrders = getShiftOrders();
  const currentNewIds = new Set(shiftOrders.filter((o) => o.status === 'new').map((o) => o.id));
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
  return false;
}

async function loadRealOrders(notifyNew = true) {
  if (!supabaseClient) return false;
  try {
    const shiftStartIso = getCurrentShiftStart().toISOString();
    const { data, error } = await supabaseClient
      .from('orders')
      .select('*')
      .gte('created_at', shiftStartIso)
      .order('created_at', { ascending: false })
      .limit(150);
    if (error) throw error;
    orders = data || [];
    reconcileNewOrderIds(notifyNew);
    renderBoard();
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
      }
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
      const idx = orders.findIndex((o) => o.id === payload.new.id);
      if (idx !== -1) {
        orders[idx] = payload.new;
        reconcileNewOrderIds(false);
        renderBoard();
        if (currentModalOrderId === payload.new.id && document.getElementById('details-dialog')?.open) {
          openDetails(payload.new.id);
        }
      }
    })
    .subscribe();
}

/* ---------- Board Rendering ---------- */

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
  const waSent = meta.waSent || {};
  const waBar = order.phone && order.status !== 'cancelled'
    ? `<div class="card-wa-bar">
        <span class="card-wa-label">WhatsApp</span>
        <button type="button" class="wa-status-btn${waSent.accepted ? ' is-sent' : ''}" onclick="sendWaStatusFromCard(${order.id}, 'accepted')">Принято</button>
        <button type="button" class="wa-status-btn${waSent.cooked ? ' is-sent' : ''}" onclick="sendWaStatusFromCard(${order.id}, 'cooked')">Готово</button>
        ${meta.deliveryType !== 'pickup' ? `<button type="button" class="wa-status-btn${waSent.delivering ? ' is-sent' : ''}" onclick="sendWaStatusFromCard(${order.id}, 'delivering')">Доставляется</button>` : ''}
      </div>`
    : '';

  card.innerHTML = `
    <div class="card-top">
      <span class="order-id">#${esc(order.id)}</span>
      <span class="badge ${timerClass}">${esc(getRelativeTimeString(order.created_at))}</span>
    </div>
    <div class="card-badges">
      <span class="badge ${meta.deliveryType === 'pickup' ? 'badge--pickup' : 'badge--delivery'}">${meta.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка'}</span>
      <span class="badge ${meta.paymentMethod === 'cash' ? 'badge--cash' : 'badge--kaspi'}">${esc(payLabel)}</span>
      <button type="button" class="badge badge--btn ${meta.paid ? 'badge--paid' : 'badge--unpaid'}" onclick="toggleOrderPaid(${order.id})" title="Отметить оплату">${meta.paid ? 'Оплачено' : 'Не оплачено'}</button>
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
    ${waBar}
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
  const sorted = [...getShiftOrders()].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  sorted.forEach((order) => {
    const st = order.status || 'new';
    if (st in counts) counts[st]++;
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
  updatePaymentSummary();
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

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId);
    if (error) {
      order.status = oldStatus;
      renderBoard();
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

function updatePaymentSummary() {
  const elKaspi = document.getElementById('sum-kaspi');
  const elCash = document.getElementById('sum-cash');
  const elTotal = document.getElementById('sum-total');
  if (!elKaspi || !elCash || !elTotal) return;

  let kaspiSum = 0;
  let cashSum = 0;

  getShiftOrders().forEach((order) => {
    if (!order || order.status === 'cancelled') return;
    const meta = extractOrderMeta(order);
    if (!meta.paid) return;
    const amt = Number(order.total) || 0;
    if (meta.paymentMethod === 'cash') cashSum += amt;
    else kaspiSum += amt;
  });

  elKaspi.textContent = fmtCurrency(kaspiSum);
  elCash.textContent = fmtCurrency(cashSum);
  elTotal.textContent = fmtCurrency(kaspiSum + cashSum);
}

window.toggleOrderPaid = async function(orderId) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;
  const curMeta = extractOrderMeta(order);
  const nextPaid = !curMeta.paid;
  const updatedItems = buildItemsPayloadWithMeta(order, { paid: nextPaid });
  const prevItems = order.items;
  order.items = updatedItems;

  if (currentModalOrderId === order.id) openDetails(order.id);
  renderBoard();

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('orders')
      .update({ items: updatedItems })
      .eq('id', order.id);
    if (error) {
      order.items = prevItems;
      if (currentModalOrderId === order.id) openDetails(order.id);
      renderBoard();
      showToast(`Не удалось обновить оплату: ${error.message}`, 'error');
      return;
    }
  } else {
    saveLocalOrders();
  }
  showToast(nextPaid ? `Заказ #${order.id} оплачен` : `Оплата снята с заказа #${order.id}`);
};

window.toggleCurrentOrderPaid = async function() {
  if (!currentModalOrderId) return;
  return window.toggleOrderPaid(currentModalOrderId);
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

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('orders')
      .update({ status: 'cancelled', items: updatedItems })
      .eq('id', order.id);
    if (error) {
      order.status = prevStatus;
      order.items = prevItems;
      renderBoard();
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
      <span class="badge ${meta.paymentMethod === 'cash' ? 'badge--cash' : 'badge--kaspi'}">${meta.paymentMethod === 'cash' ? 'Наличные' : 'Kaspi'}</span>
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
    : `Kaspi · ${meta.paid ? 'оплачено' : 'не оплачено'}`;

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
  document.getElementById('phone-order-dialog')?.close();
  showToast('Заказ по телефону оформлен');
}

/* ---------- Clock & Dialog Fallbacks ---------- */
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
}

/* ---------- PIN Lock Keypad & Service Worker ---------- */
function unlockCashierSession() {
  try { sessionStorage.setItem('sushicity_pin_ok', '1'); } catch {}
  document.documentElement.classList.add('pin-unlocked');
}

function lockCashierSession() {
  try { sessionStorage.removeItem('sushicity_pin_ok'); } catch {}
  document.documentElement.classList.remove('pin-unlocked');
}

function initPinLock() {
  const lockScreen = document.getElementById('pin-lock-screen');
  const dotsWrap = document.getElementById('pin-dots');
  const errEl = document.getElementById('pin-error');
  if (!lockScreen || !dotsWrap) return;

  let digits = '';
  let checking = false;
  let errorResetTimer = null;

  const renderDots = () => {
    dotsWrap.querySelectorAll('.pin-dot').forEach((dot, idx) => {
      dot.classList.toggle('is-filled', idx < digits.length);
    });
  };

  const resetDigits = () => {
    if (errorResetTimer) {
      clearTimeout(errorResetTimer);
      errorResetTimer = null;
    }
    digits = '';
    dotsWrap.classList.remove('is-error');
    if (errEl) errEl.textContent = '';
    renderDots();
  };

  const submitPin = async (pinCode) => {
    checking = true;
    try {
      const vr = await fetch('/api/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinCode }),
      });
      const data = await vr.json().catch(() => ({}));
      if (vr.ok && data.ok) {
        unlockCashierSession();
        resetDigits();
        showToast('Вход выполнен');
        checking = false;
        return;
      }
      dotsWrap.classList.add('is-error');
      if (errEl) errEl.textContent = data.error || 'Неверный PIN-код';
    } catch {
      dotsWrap.classList.add('is-error');
      if (errEl) errEl.textContent = 'Ошибка соединения с сервером';
    }
    checking = false;
    if (errorResetTimer) clearTimeout(errorResetTimer);
    errorResetTimer = setTimeout(() => {
      digits = '';
      dotsWrap.classList.remove('is-error');
      renderDots();
      errorResetTimer = null;
    }, 450);
  };

  const pushDigit = (d) => {
    if (checking || document.documentElement.classList.contains('pin-unlocked')) return;
    if (soundEnabled && !audioUnlocked) unlockAudioContext(false);
    if (errorResetTimer) {
      clearTimeout(errorResetTimer);
      errorResetTimer = null;
      digits = '';
    }
    if (errEl) errEl.textContent = '';
    dotsWrap.classList.remove('is-error');
    if (digits.length >= 4) return;
    digits += d;
    renderDots();
    if (digits.length === 4) {
      submitPin(digits);
    }
  };

  const popDigit = () => {
    if (checking || !digits.length) return;
    digits = digits.slice(0, -1);
    if (errEl) errEl.textContent = '';
    renderDots();
  };

  lockScreen.addEventListener('click', (e) => {
    const dig = e.target.closest('[data-pin-digit]');
    if (dig) { pushDigit(dig.dataset.pinDigit); return; }
    if (e.target.closest('[data-pin-clear]')) { resetDigits(); return; }
    if (e.target.closest('[data-pin-back]')) { popDigit(); }
  });

  document.addEventListener('keydown', (e) => {
    if (document.documentElement.classList.contains('pin-unlocked')) return;
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      pushDigit(e.key);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      popDigit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      resetDigits();
    }
  });

  document.getElementById('btn-lock-cashier')?.addEventListener('click', () => {
    resetDigits();
    lockCashierSession();
  });

  if (sessionStorage.getItem('sushicity_pin_ok') !== '1') {
    fetch('/api/verify-pin')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg && cfg.required === false) {
          unlockCashierSession();
        }
      })
      .catch(() => {});
  }
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  applyThemeUI();
  updateSoundButtonUI();
  updateJingleButtonUI();
  updateAudioUnlockBanner();
  startClock();
  setupNativeUiFallbacks();
  initPinLock();

  document.getElementById('btn-unlock-audio')?.addEventListener('click', () => {
    unlockAudioContext(true);
    showToast('Звук смены активирован');
  });
  document.addEventListener('pointerdown', () => {
    if (soundEnabled && !audioUnlocked) unlockAudioContext(false);
  }, { once: true, passive: true });

  document.getElementById('btn-new-phone-order')?.addEventListener('click', openPhoneOrderDialog);
  document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTheme);

  document.getElementById('btn-sound-toggle')?.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem(SOUND_STORAGE_KEY, soundEnabled ? 'on' : 'off'); } catch {}
    updateSoundButtonUI();
    showToast(soundEnabled ? 'Звуковые уведомления включены' : 'Звуковые уведомления отключены');
  });

  document.getElementById('btn-jingle-toggle')?.addEventListener('click', () => {
    jingleMode = jingleMode === 'goat' ? 'wolt' : 'goat';
    try { localStorage.setItem(JINGLE_STORAGE_KEY, jingleMode); } catch {}
    updateJingleButtonUI();
    unlockAudioContext(true);
    showToast(jingleMode === 'wolt' ? 'Мелодия: Вольт' : 'Мелодия: Крик козла');
  });

  document.getElementById('btn-mute-alarm')?.addEventListener('click', () => {
    orders.filter((o) => o.status === 'new').forEach((o) => mutedNewIds.add(o.id));
    updateAlarmBanner();
    showToast('Звук приглушён для текущих новых заказов');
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
    }
  });

  initSupabase();
  startAlarmLoop();

  // Refresh wait timers every 30s
  setInterval(() => renderBoard(), 30000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/crm/sw.js').catch(() => {});
    });
  }
});
