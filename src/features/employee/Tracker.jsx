import { useEffect, useState } from "react";
import { onDisconnect, ref, remove, serverTimestamp, set } from "firebase/database";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import useValue from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import { setLocationSharing } from "../../services/attendanceService";
import { approvedEmployee } from "../../utils/liveLocation";
import { activeBreak, dayStartOf, displayEmployeeId, formatTime, shiftStart, shiftEnd } from "../../utils/time";

export default function Tracker() {
  const { user } = useAuth();
  const last = useValue(`lastCheckIn/${user.uid}`);
  return last?.id ? <Session key={last.id} uid={user.uid} id={last.id} /> : null;
}
function Session({ uid, id }) {
  const record = useValue(`attendance/${id}`);
  const staff = useValue(`staff/${uid}`);
  const now = useServerNow();
  const [status, setStatus] = useState("Waiting for location...");
  const [visible, setVisible] = useState(() => document.visibilityState === "visible");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [localPause, setLocalPause] = useState(false);
  const connected = useValue(".info/connected");
  useEffect(() => {
    const change = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  const active = Boolean(approvedEmployee(staff) &&
    record?.checkInAt && !record.checkOutAt && record.dayStart === dayStartOf(now));
  const onBreak = Boolean(activeBreak(record));
  const inShift = active && now >= shiftStart(record.dayStart) && now < shiftEnd(record.dayStart);
  const allowed = active && inShift && !onBreak && record.shareLocation === true && visible && connected === true && !localPause;

  useEffect(() => {
    if (!allowed || !navigator.geolocation) return;
    const node = ref(db, `liveLocations/${uid}`);
    let stopped = false, sent = 0, watch, timer;
    const cleanup = onDisconnect(node);
    const send = async ({ coords }) => {
      if (stopped || document.visibilityState !== "visible" || Date.now() - sent < 10000) return;
      sent = Date.now();
      try {
        await set(node, { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy,
          employeeId: record.employeeId, workMode: record.workMode, attendanceId: id, updatedAt: serverTimestamp() });
        if (!stopped) setStatus(`Sharing · Last updated ${formatTime(Date.now())}`);
      } catch { if (!stopped) setStatus("Location update could not be saved."); }
    };
    const fail = (e) => {
      if (!stopped) { setStatus(e.code === 1 ? "Location permission denied." : "GPS unavailable."); remove(node).catch(() => {}); sent = 0; }
    };
    const options = { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 };
    // Register cleanup before publishing anything; never retain a location after disconnect.
    cleanup.remove().then(() => {
      if (stopped) return;
      watch = navigator.geolocation.watchPosition(send, fail, options);
      timer = setInterval(() => navigator.geolocation.getCurrentPosition(send, fail, options), 30000);
    }).catch(() => { if (!stopped) setStatus("Location sharing unavailable."); });
    return () => {
      stopped = true;
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      clearInterval(timer);
      remove(node).catch(() => {});
    };
  }, [allowed, uid, id, record?.employeeId, record?.workMode]);

  async function toggle() {
    setBusy(true); setError("");
    const enabled = record.shareLocation !== true;
    // Stopping is immediate on this device even if the backend is temporarily offline.
    if (!enabled) setLocalPause(true);
    try {
      await setLocationSharing(id, enabled);
      if (enabled) setLocalPause(false);
    } catch {
      setError(enabled ? "Could not enable location sharing." : "Sharing is paused on this device, but the preference was not saved. Retry when connected.");
    } finally { setBusy(false); }
  }
  if (!active) return null;
  const text = record.shareLocation !== true ? "Not sharing" : localPause ? "Sharing stopped on this device" : !inShift ? "Paused — scheduled shift ended" :
    onBreak ? "Paused — on break" : !visible ? "Paused — app hidden" : !connected ? "Paused — offline" : !navigator.geolocation ? "GPS unavailable on this device" : status;
  return <section className="tracking" aria-live="polite">
    <div className="section-heading"><span><b>{displayEmployeeId(record.employeeId, record.workMode)}</b> · {text}</span>
      <button disabled={busy || (!inShift && record.shareLocation !== true)} onClick={toggle}>{record.shareLocation === true ? "Stop sharing" : "Share location"}</button>
    </div>
    <small>Only authorized admins can see a fresh location during the scheduled shift, with your consent. No tracking on breaks or in the background.</small>
    {error && <p role="alert">{error}</p>}
  </section>;
}
