import { activeBreak, BREAK_TYPES, dayStartOf, shiftEnd } from "./time.js";

export function attendanceTransition(record, { uid, now, type, breakType, stamp, enabled }) {
  if (!record?.checkInAt || record.uid !== uid || record.checkOutAt || record.dayStart !== dayStartOf(now)) return;
  const current = activeBreak(record);
  if (type === "checkout") {
    const updated = { ...record, checkOutAt: stamp, shareLocation: false };
    if (current) updated.breaks = { ...record.breaks, [current]: { ...record.breaks[current], endAt: stamp } };
    return updated;
  }
  if (type === "sharing") return { ...record, shareLocation: Boolean(enabled) };
  if (!Object.hasOwn(BREAK_TYPES, breakType)) return;
  if (type === "startBreak") {
    if (now >= shiftEnd(record.dayStart) || current || record.breaks?.[breakType]?.startAt) return;
    return { ...record, breaks: { ...record.breaks, [breakType]: { startAt: stamp } } };
  }
  if (type === "endBreak" && current === breakType)
    return { ...record, breaks: { ...record.breaks, [breakType]: { ...record.breaks[breakType], endAt: stamp } } };
}
