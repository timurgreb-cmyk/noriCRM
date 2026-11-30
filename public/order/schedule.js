/* =========================================================
   SUSHI CITY — логика расписания работы (11:00–00:00) и слотов
   ========================================================= */

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.StoreSchedule = api;
    root.BakerySchedule = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const OPEN_HOUR = 11; // 11:00
  const CLOSE_HOUR = 24; // 00:00
  const SLOT_STEP_MINUTES = 30;
  const REGULAR_PREP_MINUTES = 30;
  const SET_PREP_MINUTES = 45;
  const STORE_TIMEZONE = "Asia/Almaty";

  const MONTHS_SHORT = [
    "янв", "фев", "мар", "апр", "мая", "июн",
    "июл", "авг", "сен", "окт", "ноя", "дек",
  ];

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatMinutes(totalMin) {
    const norm = ((totalMin % (24 * 60)) + 24 * 60) % (24 * 60);
    const h = Math.floor(norm / 60);
    const m = norm % 60;
    return `${pad2(h)}:${pad2(m)}`;
  }

  function formatHourLabel(hour) {
    const h = hour >= 24 ? hour % 24 : hour;
    return `${pad2(h)}:00`;
  }

  function ceilToStep(minutes, step = SLOT_STEP_MINUTES) {
    return Math.ceil(minutes / step) * step;
  }

  function getStoreClock(now = new Date()) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: STORE_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(now);

      const map = {};
      for (const p of parts) {
        if (p.type !== "literal") map[p.type] = Number(p.value);
      }
      const hour = map.hour === 24 ? 0 : map.hour;
      const minute = map.minute;
      return {
        year: map.year,
        month: map.month,
        day: map.day,
        hour,
        minute,
        totalMinutes: hour * 60 + minute,
      };
    } catch {
      const hour = now.getHours();
      const minute = now.getMinutes();
      return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
        hour,
        minute,
        totalMinutes: hour * 60 + minute,
      };
    }
  }

  function formatOffsetDate(clock, dayOffset) {
    const utc = new Date(Date.UTC(clock.year, clock.month - 1, clock.day + dayOffset));
    return `${utc.getUTCDate()} ${MONTHS_SHORT[utc.getUTCMonth()]}`;
  }

  function dayNameForOffset(dayOffset, dateLabel) {
    if (dayOffset === 0) return "Сегодня";
    if (dayOffset === 1) return "Завтра";
    return dateLabel;
  }

  /**
   * Возвращает 'OPEN' (11:00–23:59) или 'CLOSED' (00:00–10:59).
   */
  function getStoreStatus(now = new Date()) {
    const { totalMinutes } = getStoreClock(now);
    const openMin = OPEN_HOUR * 60;
    const closeMin = CLOSE_HOUR * 60;
    return totalMinutes >= openMin && totalMinutes < closeMin ? "OPEN" : "CLOSED";
  }

  function buildDaySlots(startMin, dayOffset, clock, isAfterHours, includeAsap) {
    const closeMin = CLOSE_HOUR * 60;
    const lastStartMin = closeMin - SLOT_STEP_MINUTES;
    const dateLabel = formatOffsetDate(clock, dayOffset);
    const dayLabel = dayNameForOffset(dayOffset, dateLabel);
    const slots = [];

    if (includeAsap && dayOffset === 0 && !isAfterHours) {
      slots.push({
        id: "asap",
        range: "Ближайшее время (30–45 мин)",
        start: "ASAP",
        end: "",
        dayOffset: 0,
        dayLabel,
        dateLabel,
        isAfterHours: false,
        whatsappLabel: "Как можно скорее (30–45 мин)",
      });
    }

    for (let t = startMin; t <= lastStartMin; t += SLOT_STEP_MINUTES) {
      const start = formatMinutes(t);
      const end = formatMinutes(t + SLOT_STEP_MINUTES);
      const range = `${start}–${end}`;
      const baseText = `${dayLabel} к ${range}`;
      slots.push({
        id: `d${dayOffset}_${start}`,
        range,
        start,
        end,
        dayOffset,
        dayLabel,
        dateLabel,
        isAfterHours,
        whatsappLabel: isAfterHours
          ? `${baseText} (Предзаказ к открытию 11:00)`
          : baseText,
      });
    }
    return slots;
  }

  function getScheduleGroups(hasLargeSet = false, now = new Date()) {
    const clock = getStoreClock(now);
    const status = getStoreStatus(now);
    const isAfterHours = status === "CLOSED";
    const openMin = OPEN_HOUR * 60;
    const closeMin = CLOSE_HOUR * 60;
    const firstSlot = openMin + SLOT_STEP_MINUTES; // 11:30
    const lastStartMin = closeMin - SLOT_STEP_MINUTES; // 23:30
    const prepMinutes = hasLargeSet ? SET_PREP_MINUTES : REGULAR_PREP_MINUTES;

    let primaryDayOffset = 0;
    let primaryStartMin = firstSlot;
    let allowAsap = false;

    if (status === "CLOSED") {
      // 00:00–10:59 -> ближайшие слоты сегодня с 11:30
      primaryDayOffset = 0;
      primaryStartMin = firstSlot;
    } else {
      const candidateStart = Math.max(
        firstSlot,
        ceilToStep(clock.totalMinutes + prepMinutes)
      );
      if (candidateStart > lastStartMin) {
        primaryDayOffset = 1;
        primaryStartMin = firstSlot;
      } else {
        primaryDayOffset = 0;
        primaryStartMin = candidateStart;
        allowAsap = true;
      }
    }

    const nextDayOffset = primaryDayOffset + 1;
    const primaryDate = formatOffsetDate(clock, primaryDayOffset);
    const nextDate = formatOffsetDate(clock, nextDayOffset);

    return [
      {
        dayOffset: primaryDayOffset,
        dayLabel: dayNameForOffset(primaryDayOffset, primaryDate),
        dateLabel: primaryDate,
        slots: buildDaySlots(primaryStartMin, primaryDayOffset, clock, isAfterHours, allowAsap),
      },
      {
        dayOffset: nextDayOffset,
        dayLabel: dayNameForOffset(nextDayOffset, nextDate),
        dateLabel: nextDate,
        slots: buildDaySlots(firstSlot, nextDayOffset, clock, false, false),
      },
    ];
  }

  function getHeaderStatusText(now = new Date()) {
    const status = getStoreStatus(now);
    return status === "OPEN"
      ? `Открыто до ${formatHourLabel(CLOSE_HOUR)}`
      : `Сейчас закрыты · Откроемся в ${formatHourLabel(OPEN_HOUR)}`;
  }

  return {
    OPEN_HOUR,
    CLOSE_HOUR,
    SLOT_STEP_MINUTES,
    STORE_TIMEZONE,
    formatHourLabel,
    getStoreClock,
    getBakeryClock: getStoreClock,
    getStoreStatus,
    getBakeryStatus: getStoreStatus,
    getScheduleGroups,
    getHeaderStatusText,
  };
});
