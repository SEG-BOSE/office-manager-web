import { dateKey, dayStartOf } from "./time";

export const TYPES = ["Casual", "Sick", "Earned", "Unpaid", "Half day"];
export const today = () => dateKey(dayStartOf(Date.now()));

// Working days only: Sundays and holidays are not counted
export function leaveDays({ type, startDate, endDate }, holidays) {
  let days = 0;
  for (let t = Date.parse(startDate); t <= Date.parse(endDate); t += 86400000) {
    if (new Date(t).getUTCDay() !== 0 && !holidays[dateKey(t)]) days++;
  }
  return type === "Half day" ? days / 2 : days;
}

export const overlaps = (a, b) => a.startDate <= b.endDate && b.startDate <= a.endDate;

// Approved days of one type, in the current year (by start date)
export const used = (requests, type, holidays) =>
  requests
    .filter((r) => r.type === type && r.status === "approved" && r.startDate.slice(0, 4) === today().slice(0, 4))
    .reduce((sum, r) => sum + leaveDays(r, holidays), 0);
