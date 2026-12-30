import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import useEmployeeRecords from "../../hooks/useEmployeeRecords";
import useValue from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import WeekHours from "../../components/WeekHours";
import { DAY, dayStartOf, dateKey, latestByDay, isSunday, attendanceStatus, displayEmployeeId,
  breakDescription, grossDuration, breakDuration, duration, formatTime, weekStats } from "../../utils/time";

function dayInfo(day, today, attendance, holidays, leaves, now) {
  const key = dateKey(day);
  const leave = leaves.find((r) => r.status === "approved" && r.startDate <= key && key <= r.endDate);
  if (attendance) return { name: attendanceStatus(attendance, today, now), cls: attendance.checkOutAt ? "present" : day < today ? "missing" : "active" };
  if (holidays[key]) return { name: holidays[key].name || "Holiday", cls: "holiday" };
  if (isSunday(day)) return { name: "Day off", cls: "off" };
  if (leave) return { name: leave.type === "Half day" ? "Half-day leave" : "Approved leave", cls: "leave" };
  return day < today ? { name: "No record", cls: "missing" } : { name: "Scheduled", cls: "scheduled" };
}
export default function WorkCalendar() {
  const { user } = useAuth();
  const { records, error } = useEmployeeRecords("attendance", user.uid);
  const { records: leaves, error: leaveError } = useEmployeeRecords("leaveRequests", user.uid);
  const holidays = useValue("holidays");
  const now = useServerNow();
  const today = dayStartOf(now);
  const [month, setMonth] = useState(() => dateKey(today).slice(0, 7));
  const [selected, setSelected] = useState(today);
  if (error || leaveError) return <p role="alert">{error || leaveError}</p>;
  if (!records || !holidays || !leaves) return <p>Loading calendar...</p>;
  const start = Date.parse(month + "-01T00:00:00Z");
  const d = new Date(start);
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  const slots = (d.getUTCDay() + 6) % 7;
  const days = Array.from({ length: (next - start) / DAY }, (_, i) => start + i * DAY);
  const attendance = latestByDay(records);
  const selectedRecord = attendance.get(selected);
  const info = dayInfo(selected, today, selectedRecord, holidays, leaves, now);
  function move(delta) {
    const moved = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta, 1);
    setMonth(dateKey(moved).slice(0, 7)); setSelected(moved);
  }
  return <>
    <div className="section-heading"><h1>Work calendar</h1><span className="mode-badge">Mon–Sat · 9 AM–5 PM IST</span></div>
    <WeekHours stats={weekStats(records, selected, now, holidays, leaves)} />
    <section className="stat calendar-card">
      <div className="section-heading calendar-header">
        <button onClick={() => move(-1)} aria-label="Previous month">‹</button>
        <h2>{d.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
        <button onClick={() => move(1)} aria-label="Next month">›</button>
        <button className="secondary-button" onClick={() => { setMonth(dateKey(today).slice(0, 7)); setSelected(today); }}>Today</button>
      </div>
      <div className="calendar-grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => <div className="weekday" key={label}>{label}</div>)}
        {Array.from({ length: slots }, (_, i) => <span key={`empty-${i}`} />)}
        {days.map((day) => {
          const status = dayInfo(day, today, attendance.get(day), holidays, leaves, now);
          return <button key={day} type="button" aria-pressed={selected === day} className={`calendar-day ${status.cls} ${selected === day ? "selected" : ""}`}
            onClick={() => setSelected(day)} title={`${dateKey(day)}: ${status.name}`}>
            <b>{new Date(day).getUTCDate()}</b><small>{status.name}</small>
          </button>;
        })}
      </div>
      <div className="calendar-legend">{[["present","Completed"],["active","Checked in"],["scheduled","Scheduled"],["leave","Leave"],["holiday","Holiday"],["off","Day off"],["missing","No record / incomplete"]].map(([cls,label]) => <span key={cls} className={cls}>● {label}</span>)}</div>
    </section>
    <section className="stat calendar-detail">
      <div className="section-heading"><h2>{dateKey(selected)}</h2><span className={`calendar-status ${info.cls}`}>{info.name}</span></div>
      {selectedRecord ? <>
        <p>{displayEmployeeId(selectedRecord.employeeId, selectedRecord.workMode)}</p>
        <div className="hours-grid">
          <div><span>Check in</span><strong>{formatTime(selectedRecord.checkInAt)}</strong></div>
          <div><span>Check out</span><strong>{formatTime(selectedRecord.checkOutAt)}</strong></div>
          <div><span>Gross</span><strong>{grossDuration(selectedRecord, now)}</strong></div>
          <div><span>Net worked</span><strong>{duration(selectedRecord, now)}</strong></div>
        </div>
        <p>Lunch: {breakDescription(selectedRecord, "lunch")} · Snacks: {breakDescription(selectedRecord, "snacks")} · Total break: {breakDuration(selectedRecord, now)}</p>
      </> : <p>No attendance recorded for this date.</p>}
    </section>
  </>;
}
