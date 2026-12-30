import { useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { Utensils, Coffee } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { checkIn, checkOut, startBreak, endBreak } from "../../services/attendanceService";
import { activeBreak, attendanceStatus, BREAK_TYPES, breakDescription, canCheckIn, dayStartOf, displayEmployeeId, duration,
  earlyMinutes, formatDate, formatTime, grossDuration, breakDuration, lateMinutes, latestByDay, modeLabel, isWorkday, shiftEnd } from "../../utils/time";
import useValue from "../../hooks/useValue";
import useEmployeeRecords from "../../hooks/useEmployeeRecords";
import useServerNow from "../../hooks/useServerNow";
import ExceptionRequest from "./ExceptionRequest";

export default function Attendance() {
  const { user, profile } = useAuth();
  const { records, error } = useEmployeeRecords("attendance", user.uid);
  const now = useServerNow();
  const today = dayStartOf(now);
  const [mode, setMode] = useState("onsite");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const holidays = useValue("holidays");

  if (error) return <p role="alert">{error}</p>;
  if (!records || !holidays) return <p>Loading attendance...</p>;
  const current = latestByDay(records).get(today);
  const currentBreak = activeBreak(current);
  const open = current && !current.checkOutAt;
  const available = canCheckIn(now, holidays);
  const sorted = [...records].sort((a, b) => b.dayStart - a.dayStart);

  async function run(action) {
    setBusy(true); setMessage("");
    try { await action(); } catch (e) { setMessage(e.message || "Could not save your attendance."); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="section-heading dashboard-heading"><h1>Attendance</h1><span className="mode-badge">9 AM – 5 PM IST · Mon–Sat</span></div>
      <section className="stat shift-panel">
        <div className="section-heading"><div><h2>Today's shift</h2><p>{formatDate(now)} · {formatTime(now)}</p></div>
          <StatusBadge status={attendanceStatus(current, today, now)} /></div>
        {!profile.employeeId && <p>Ask your admin to assign your employee ID first.</p>}
        {!current && profile.employeeId && <>
          <label className="field-label">Work mode
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="onsite">Onsite</option><option value="wfh">Work from home</option>
            </select>
          </label>
          <p>Attendance ID: <b>{displayEmployeeId(profile.employeeId, mode)}</b></p>
          <label className="consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>Share my live location with authorized office admins during this shift, only while this app is visible and I am working. I can stop sharing at any time. For onsite check-in, my current location is also saved once for office verification if GPS is available.</span></label>
          {!available && <p>{isWorkday(today, holidays) ? "Check-in opens at 9 AM and closes at 5 PM." : "Today is a scheduled day off."}</p>}
          <button disabled={busy || !available} onClick={() => run(() => checkIn(user.uid, profile.employeeId, mode, consent))}>
            {busy ? "Saving..." : "Check in"}
          </button>
        </>}
        {current && <>
          <p><b>{displayEmployeeId(current.employeeId, current.workMode)}</b> · {modeLabel(current.workMode)}</p>
          <div className="hours-grid">
            <div><span>Check in</span><strong>{formatTime(current.checkInAt)}</strong></div>
            <div><span>Check out</span><strong>{formatTime(current.checkOutAt)}</strong></div>
            <div><span>Gross</span><strong>{grossDuration(current, now)}</strong></div>
            <div><span>Net worked</span><strong>{duration(current, now)}</strong></div>
          </div>
          <div className="break-grid">
            {Object.entries(BREAK_TYPES).map(([type, label]) => {
              const b = current.breaks?.[type];
              return <div className="break-panel" key={type}>
                <div className="break-heading"><span className="metric-icon tone-amber">{type === "lunch" ? <Utensils size={18} /> : <Coffee size={18} />}</span><b>{label} break</b></div><p>{breakDescription(current, type)}</p>
                {open && !b?.endAt && (b?.startAt
                  ? <button disabled={busy} onClick={() => run(() => endBreak(current.id, type))}>End {label.toLowerCase()} break</button>
                  : <button disabled={busy || Boolean(currentBreak) || now >= shiftEnd(today)} onClick={() => run(() => startBreak(current.id, type))}>Start {label.toLowerCase()} break</button>)}
              </div>;
            })}
          </div>
          {open && <button className="checkout" disabled={busy} onClick={() => run(() => checkOut(current.id))}>Check out{currentBreak ? " (ends active break)" : ""}</button>}
          {current.checkOutAt && <p>Today's attendance is complete.</p>}
        </>}
        {message && <p role="alert" className="error-text">{message}</p>}
      </section>
      {current && <ExceptionRequest key={current.id} id={current.id} record={current} uid={user.uid} />}
      <h2>Attendance history</h2>
      <div className="table">
        <table><thead><tr><th>Date</th><th>Mode ID</th><th>Check in</th><th>Check out</th><th>Lunch</th><th>Snacks</th><th>Late / early (min)</th><th>Gross</th><th>Breaks</th><th>Net worked</th></tr></thead>
          <tbody>{sorted.map((r) => <tr key={r.id}>
            <td>{formatDate(r.checkInAt)}</td><td>{displayEmployeeId(r.employeeId, r.workMode)}</td>
            <td>{formatTime(r.checkInAt)}</td><td>{!r.checkOutAt && r.dayStart < today ? "Missing" : formatTime(r.checkOutAt)}</td>
            <td>{breakDescription(r, "lunch")}</td><td>{breakDescription(r, "snacks")}</td>
            <td>{lateMinutes(r, holidays)} / {earlyMinutes(r, holidays)}</td>
            <td>{grossDuration(r, now)}</td><td>{breakDuration(r, now)}</td><td>{duration(r, now)}</td>
          </tr>)}</tbody>
        </table>
        {!records.length && <p>No attendance recorded yet.</p>}
      </div>
    </>
  );
}
