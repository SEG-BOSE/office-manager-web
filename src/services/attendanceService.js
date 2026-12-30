import { get, onValue, ref, runTransaction, serverTimestamp, update } from "firebase/database";
import { auth, db } from "../firebase";
import { canCheckIn, dayStartOf } from "../utils/time";
import { attendanceTransition } from "../utils/attendanceTransitions";

export const serverOffset = () => new Promise((resolve, reject) =>
  onValue(ref(db, ".info/serverTimeOffset"), (s) => resolve(s.val() || 0), reject, { onlyOnce: true }));
const serverNow = async () => Date.now() + await serverOffset();

// Onsite verification is optional; a denied GPS permission doesn't block attendance.
const optionalLocation = () => new Promise((resolve) => {
  if (!navigator.geolocation) return resolve(null);
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
    () => resolve(null),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
});

export async function checkIn(uid, employeeId, workMode, shareLocation = false) {
  if (uid !== auth.currentUser?.uid || !employeeId || !["onsite", "wfh"].includes(workMode))
    throw new Error("Invalid employee or work mode.");
  const holidays = (await get(ref(db, "holidays"))).val() || {};
  let now = await serverNow();
  if (!canCheckIn(now, holidays)) throw new Error("Check-in is available on scheduled workdays, 9:00 AM–5:00 PM IST.");
  const day = dayStartOf(now);
  const last = (await get(ref(db, `lastCheckIn/${uid}`))).val();
  if (last?.day === day) throw new Error("Today's attendance already exists.");
  // Same employee/day has the same record ID to avoid parallel duplicate rows.
  const id = `shift-${uid}-${day}`;
  const checkInLocation = workMode === "onsite" && shareLocation ? await optionalLocation() : null;
  now = await serverNow();
  if (dayStartOf(now) !== day || !canCheckIn(now, holidays)) throw new Error("Today's shift has ended.");
  // Atomic multi-path update preserves the existing attendance/lastCheckIn schema.
  // Firebase rules must reject overwrites of the immutable original check-in.
  await update(ref(db), {
    [`lastCheckIn/${uid}`]: { day, id },
    [`attendance/${id}`]: { uid, employeeId, dayStart: day, workMode, shareLocation: Boolean(shareLocation),
      ...(checkInLocation ? { checkInLocation } : {}), checkInAt: serverTimestamp() },
  });
}

async function changeAttendance(id, action) {
  const node = ref(db, `attendance/${id}`);
  const uid = auth.currentUser?.uid;
  const now = await serverNow();
  const previous = (await get(node)).val();
  // Read once to warm cache; the transaction revalidates after any concurrent update.
  if (!previous || previous.uid !== uid) throw new Error("Attendance not found.");
  const result = await runTransaction(node, (record) =>
    attendanceTransition(record, { ...action, uid, now, stamp: serverTimestamp() }),
    { applyLocally: false });
  if (!result.committed) throw new Error("Attendance changed or the selected action is unavailable. Refresh and try again.");
}
export const checkOut = (id) => changeAttendance(id, { type: "checkout" });
export const startBreak = (id, breakType) => changeAttendance(id, { type: "startBreak", breakType });
export const endBreak = (id, breakType) => changeAttendance(id, { type: "endBreak", breakType });
export const setLocationSharing = (id, enabled) => changeAttendance(id, { type: "sharing", enabled });
