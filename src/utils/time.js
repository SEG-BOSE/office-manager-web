export const IST = 19800000; // +05:30 milliseconds
export const DAY = 86400000;
export const HOUR = 3600000;
export const SHIFT_START = 9;
export const SHIFT_END = 17;
export const WEEKLY_GROSS_HOURS = 48;
export const BREAK_TYPES = { lunch: "Lunch", snacks: "Snacks" };

export const dayStartOf = (ms) => Math.floor((ms + IST) / DAY) * DAY;
export const isSunday = (dayStart) => new Date(dayStart).getUTCDay() === 0;
export const dateKey = (dayStart) => new Date(dayStart).toISOString().slice(0, 10);
export const isWorkday = (day, holidays = {}) => !isSunday(day) && !holidays[dateKey(day)];
export const shiftStart = (day) => day - IST + SHIFT_START * HOUR;
export const shiftEnd = (day) => day - IST + SHIFT_END * HOUR;
export const weekStartOf = (day) => day - ((new Date(day).getUTCDay() + 6) % 7) * DAY;
export const canCheckIn = (now, holidays = {}) => {
  const day = dayStartOf(now);
  return isWorkday(day, holidays) && now >= shiftStart(day) && now < shiftEnd(day);
};
export const modeLabel = (mode) => mode === "onsite" ? "Onsite" : mode === "wfh" ? "Work from home" : "—";
export const displayEmployeeId = (id, mode) => {
  if (!id) return "—";
  return mode === "onsite" ? `ONSITE-${id}` : mode === "wfh" ? `WFH-${id}` : id;
};
export function lateMinutes(record, holidays = {}) {
  if (!record?.checkInAt || !isWorkday(record.dayStart, holidays)) return 0;
  return Math.max(0, Math.floor((record.checkInAt - shiftStart(record.dayStart)) / 60000));
}
export function earlyMinutes(record, holidays = {}) {
  if (!record?.checkOutAt || !isWorkday(record.dayStart, holidays)) return 0;
  return Math.max(0, Math.floor((shiftEnd(record.dayStart) - record.checkOutAt) / 60000));
}
const show = (ms, options) => new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...options });
export const formatDate = (ms) => ms ? show(ms, { dateStyle: "medium" }) : "—";
export const formatTime = (ms) => ms ? show(ms, { timeStyle: "short" }) : "—";
export const formatHours = (ms) => {
  const m = Math.max(0, Math.floor((Number(ms) || 0) / 60000));
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};
export const activeBreak = (record) => Object.keys(BREAK_TYPES).find(
  (type) => record?.breaks?.[type]?.startAt && !record.breaks[type].endAt
) || null;

// Older open sessions have no confirmed checkout, so cannot contribute hours.
export const recordEnd = (record, now = Date.now()) => {
  if (!record?.checkInAt) return 0;
  if (record.checkOutAt) return record.checkOutAt;
  if (record.dayStart !== dayStartOf(now)) return 0;
  return Math.min(now, shiftEnd(record.dayStart));
};
export function grossMs(record, now = Date.now()) {
  const end = recordEnd(record, now);
  return end ? Math.max(0, end - record.checkInAt) : 0;
}
export function breakMs(record, now = Date.now()) {
  const end = recordEnd(record, now);
  if (!end) return 0;
  const intervals = Object.values(record.breaks || {})
    .filter((b) => Number.isFinite(b?.startAt))
    .map((b) => [Math.max(record.checkInAt, b.startAt), Math.min(end, b.endAt || end)])
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);
  let total = 0, lastEnd = 0;
  for (const [s, e] of intervals) {
    total += Math.max(0, e - Math.max(s, lastEnd));
    lastEnd = Math.max(lastEnd, e);
  }
  return Math.min(grossMs(record, now), total);
}
export const netMs = (record, now = Date.now()) => Math.max(0, grossMs(record, now) - breakMs(record, now));
export const duration = (record, now = Date.now()) => recordEnd(record, now) ? formatHours(netMs(record, now)) : "—";
export const grossDuration = (record, now = Date.now()) => recordEnd(record, now) ? formatHours(grossMs(record, now)) : "—";
export const breakDuration = (record, now = Date.now()) => recordEnd(record, now) ? formatHours(breakMs(record, now)) : "—";
export function breakDescription(record, type) {
  const b = record?.breaks?.[type];
  return b?.startAt ? `${formatTime(b.startAt)} – ${b.endAt ? formatTime(b.endAt) : "in progress"}` : "—";
}
export const latestByDay = (records) => {
  const unique = new Map();
  for (const r of records) {
    if (!Number.isFinite(r.dayStart) || !r.checkInAt) continue;
    if (!unique.has(r.dayStart) || unique.get(r.dayStart).checkInAt < r.checkInAt) unique.set(r.dayStart, r);
  }
  return unique;
};
export const attendanceStatus = (record, today, now = Date.now()) => !record ? "No attendance" : record.checkOutAt ? "Completed" :
  record.dayStart < today ? "Missing checkout" : now >= shiftEnd(record.dayStart) ? "Awaiting checkout" : activeBreak(record) ? `On ${BREAK_TYPES[activeBreak(record)].toLowerCase()} break` : "Checked in";
export function weekStats(records, day, now = Date.now(), holidays = {}, leaves = []) {
  const start = weekStartOf(day);
  const end = start + 7 * DAY;
  const week = [...latestByDay(records).values()].filter((r) => r.dayStart >= start && r.dayStart < end);
  const gross = week.reduce((sum, r) => sum + grossMs(r, now), 0);
  const breaks = week.reduce((sum, r) => sum + breakMs(r, now), 0);
  const target = WEEKLY_GROSS_HOURS * HOUR;
  let scheduled = 0;
  for (let d = start; d < end; d += DAY) {
    if (!isWorkday(d, holidays)) continue;
    const key = dateKey(d);
    const approved = leaves.filter((l) => l.status === "approved" && l.startDate <= key && l.endDate >= key);
    scheduled += approved.some((l) => l.type !== "Half day") ? 0 : (approved.length ? 4 : 8) * HOUR;
  }
  return { start, end: end - DAY, gross, breaks, net: Math.max(0, gross - breaks), target, scheduled,
    days: week.length, missing: week.filter((r) => !r.checkOutAt && r.dayStart < dayStartOf(now)).length,
    provisional: week.some((r) => !r.checkOutAt && r.dayStart === dayStartOf(now)) };
}
