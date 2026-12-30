import { activeBreak, dayStartOf, shiftStart, shiftEnd } from "./time.js";
export const FRESH_LOCATION_MS = 120000;
export const approvedEmployee = (staff) => staff?.approved === true && staff.role === "employee" && staff.status !== "disabled" && staff.status !== "rejected";
export function freshPosition(record, gps, staff, now) {
  if (!approvedEmployee(staff) || !record?.checkInAt || record.checkOutAt || activeBreak(record) ||
      record.dayStart !== dayStartOf(now) || now < shiftStart(record.dayStart) || now >= shiftEnd(record.dayStart) ||
      record.shareLocation !== true || gps?.attendanceId !== record.id ||
      gps.employeeId !== record.employeeId || gps.workMode !== record.workMode ||
      !Number.isFinite(gps.updatedAt) || now - gps.updatedAt >= FRESH_LOCATION_MS || gps.updatedAt > now + 10000 ||
      !Number.isFinite(gps.lat) || !Number.isFinite(gps.lng) ||
      Math.abs(gps.lat) > 90 || Math.abs(gps.lng) > 180) return null;
  return { lat: gps.lat, lng: gps.lng };
}
