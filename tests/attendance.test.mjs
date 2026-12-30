import test from "node:test";
import assert from "node:assert/strict";
import { DAY, HOUR, WEEKLY_GROSS_HOURS, activeBreak, canCheckIn, dayStartOf, dateKey, shiftStart, shiftEnd, lateMinutes,
  earlyMinutes, grossMs, netMs, breakMs, displayEmployeeId, weekStats, weekStartOf, duration } from "../src/utils/time.js";
import { attendanceTransition } from "../src/utils/attendanceTransitions.js";
import { freshPosition } from "../src/utils/liveLocation.js";

const monday = Date.parse("2026-12-28T00:00:00Z");
const start = shiftStart(monday);
const end = shiftEnd(monday);
const complete = (day, fields = {}) => ({
  uid: "test-uid", employeeId: "EMP-0001", workMode: "onsite", dayStart: day,
  checkInAt: shiftStart(day), checkOutAt: shiftEnd(day), ...fields,
});
test("IST shift boundaries, Monday–Saturday and holidays", () => {
  assert.equal(dayStartOf(start), monday);
  assert.equal(dateKey(dayStartOf(Date.parse("2026-12-27T18:30:00Z"))), "2026-12-28");
  assert.equal(end - start, 8 * HOUR);
  assert.equal(canCheckIn(start - 1), false);
  assert.equal(canCheckIn(start), true);
  assert.equal(canCheckIn(end), false);
  assert.equal(canCheckIn(start + 5 * DAY), true);
  assert.equal(canCheckIn(start + 6 * DAY), false);
  assert.equal(canCheckIn(start, { "2026-12-28": { name: "Holiday" } }), false);
  assert.equal(weekStartOf(monday + 6 * DAY), monday);
});
test("Stable employee ID with current work-mode display ID", () => {
  assert.equal(displayEmployeeId("EMP-0001", "onsite"), "ONSITE-EMP-0001");
  assert.equal(displayEmployeeId("EMP-0001", "wfh"), "WFH-EMP-0001");
  assert.equal(displayEmployeeId("EMP-0001"), "EMP-0001");
});
test("Lunch and snacks subtract from gross without overlapping", () => {
  const r = complete(monday, { breaks: {
    lunch: { startAt: start + 4 * HOUR, endAt: start + 5 * HOUR },
    snacks: { startAt: start + 6 * HOUR, endAt: start + 6.25 * HOUR },
  }});
  assert.equal(grossMs(r, end), 8 * HOUR);
  assert.equal(breakMs(r, end), 1.25 * HOUR);
  assert.equal(netMs(r, end), 6.75 * HOUR);
  assert.equal(duration(r, end), "6h 45m");
  assert.equal(activeBreak(r), null);
});
test("Active break is provisional; missing previous checkout adds no hours", () => {
  const r = complete(monday, { checkOutAt: null, breaks: { lunch: { startAt: start + 4 * HOUR } } });
  assert.equal(activeBreak(r), "lunch");
  assert.equal(grossMs(r, start + 4.5 * HOUR), 4.5 * HOUR);
  assert.equal(netMs(r, start + 4.5 * HOUR), 4 * HOUR);
  assert.equal(grossMs(r, start + DAY), 0);
  assert.equal(grossMs(r, end + HOUR), 8 * HOUR);
});
test("Late/early flags and 48-hour gross target", () => {
  assert.equal(WEEKLY_GROSS_HOURS, 48);
  assert.equal(lateMinutes(complete(monday, { checkInAt: start + 15 * 60000 })), 15);
  assert.equal(earlyMinutes(complete(monday, { checkOutAt: end - 30 * 60000 })), 30);
  const fullWeek = Array.from({ length: 6 }, (_, i) => complete(monday + i*DAY));
  const stats = weekStats([...fullWeek, fullWeek[0]], monday, end + 6 * DAY);
  assert.equal(stats.gross, 48 * HOUR);
  assert.equal(stats.net, 48 * HOUR);
  assert.equal(stats.days, 6);
  assert.equal(stats.target, 48 * HOUR);
  assert.equal(stats.scheduled, 48 * HOUR);
  const adjusted = weekStats([], monday, end, { "2026-12-28": { name: "Holiday" } },
    [{ status: "approved", type: "Half day", startDate: "2026-12-29", endDate: "2026-12-29" }]);
  assert.equal(adjusted.scheduled, 36 * HOUR);
});
test("Map exposes only fresh, approved, consenting, current work sessions", () => {
  const now = start + HOUR;
  const staff = { role: "employee", approved: true, status: "active" };
  const r = complete(monday, { id: "test-session", shareLocation: true, checkOutAt: null });
  const gps = { attendanceId: r.id, employeeId: r.employeeId, workMode: r.workMode, lat: 1, lng: 2, updatedAt: now - 1000 };
  assert.deepEqual(freshPosition(r, gps, staff, now), { lat: 1, lng: 2 });
  for (const r2 of [{ ...r, shareLocation: false }, { ...r, checkOutAt: now }, { ...r, breaks: { lunch: { startAt: now } } },
    { ...r, dayStart: monday - DAY }, { ...r, id: "another-session" }]) assert.equal(freshPosition(r2, gps, staff, now), null);
  assert.equal(freshPosition(r, { ...gps, updatedAt: now - 120000 }, staff, now), null);
  assert.equal(freshPosition(r, gps, { ...staff, status: "disabled" }, now), null);
  assert.equal(freshPosition(r, gps, staff, end), null);
  assert.equal(freshPosition(r, null, staff, now), null);
});

test("Break state transitions prevent overlap/repeat and checkout closes the active break", () => {
  const original = complete(monday, { checkOutAt: null, shareLocation: true });
  const action = (record, type, breakType, now) =>
    attendanceTransition(record, { type, breakType, uid: original.uid, now, stamp: now });
  const lunch = action(original, "startBreak", "lunch", start + 4 * HOUR);
  assert.equal(activeBreak(lunch), "lunch");
  assert.equal(action(lunch, "startBreak", "snacks", start + 4.5 * HOUR), undefined);
  const ended = action(lunch, "endBreak", "lunch", start + 5 * HOUR);
  assert.equal(activeBreak(ended), null);
  assert.equal(action(ended, "startBreak", "lunch", start + 5.25 * HOUR), undefined);
  const snacks = action(ended, "startBreak", "snacks", start + 6 * HOUR);
  const checkedOut = action(snacks, "checkout", null, end);
  assert.equal(checkedOut.checkOutAt, end);
  assert.equal(checkedOut.breaks.snacks.endAt, end);
  assert.equal(checkedOut.shareLocation, false);
  assert.equal(action(checkedOut, "startBreak", "snacks", end), undefined);
  assert.equal(action(original, "startBreak", "snacks", end), undefined);
  assert.equal(attendanceTransition(original, { uid: "other", type: "checkout", now: end, stamp: end }), undefined);
});
