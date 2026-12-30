import { useAuth } from "../../context/AuthContext";
import useValue from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import { activeBreak, dayStartOf, displayEmployeeId, formatTime, shiftStart, shiftEnd } from "../../utils/time";

export default function LocationStatus() {
  const { user } = useAuth();
  const gps = useValue(`liveLocations/${user.uid}`);
  const last = useValue(`lastCheckIn/${user.uid}`);
  const now = useServerNow();
  return <LocationDetails key={last?.id || "none"} uid={user.uid} id={last?.id} gps={gps} now={now} />;
}
function LocationDetails({ uid, id, gps, now }) {
  const record = useValue(id ? `attendance/${id}` : `lastCheckIn/${uid}`);
  const active = record?.checkInAt && !record.checkOutAt && record.dayStart === dayStartOf(now) &&
    now >= shiftStart(record.dayStart) && now < shiftEnd(record.dayStart) && !activeBreak(record) && record.shareLocation === true;
  const fresh = active && gps?.attendanceId === id && gps.updatedAt && now - gps.updatedAt < 120000;
  return <><h1>Live location status</h1><section className="stat">
    <p>Employee ID: <b>{displayEmployeeId(record?.employeeId, record?.workMode)}</b></p>
    {fresh ? <><p>Sharing while the app is visible.</p><p>Last update: {formatTime(gps.updatedAt)} · Accuracy: {Math.round(gps.accuracy)} m</p></> :
      <p>No current shared location. Check in and enable sharing during the shift if you choose.</p>}
    <p>Use the sharing control at the top of the employee portal to stop or resume. Location sharing stops on breaks, checkout, or when the app is hidden.</p>
  </section></>;
}
