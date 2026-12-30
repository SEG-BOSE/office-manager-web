import { useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { Search, CalendarDays } from "lucide-react";
import useValue from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import { dateKey, dayStartOf, duration, formatTime, lateMinutes, earlyMinutes, displayEmployeeId, breakDescription, breakDuration, grossDuration, attendanceStatus } from "../../utils/time";
import Exceptions from "./Exceptions";

export default function AdminAttendance() {
  const now = useServerNow();
  const [date, setDate] = useState(dateKey(dayStartOf(now)));
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("");
  const records = useValue("attendance");
  const staff = useValue("staff");
  const holidays = useValue("holidays");
  if (!records || !staff || !holidays) return <p>Loading...</p>;

  const rows = Object.entries(records).filter(([, r]) =>
    dateKey(r.dayStart) === date && (!mode || r.workMode === mode) &&
    `${staff[r.uid]?.name} ${displayEmployeeId(r.employeeId, r.workMode)}`.toLowerCase().includes(search.toLowerCase()));
  return <>
    <div className="dashboard-heading section-heading"><div><h1>Attendance management</h1><p>Review check-ins, breaks, checkouts and working time.</p></div><span className="date-chip"><CalendarDays size={17} /> 9 AM – 5 PM IST</span></div>
    <div className="panel directory-toolbar"><input aria-label="Attendance date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <div className="search-input"><Search size={18} /><input aria-label="Search attendance" placeholder="Search name or ID" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <select aria-label="Filter work mode" value={mode} onChange={(e) => setMode(e.target.value)}><option value="">All modes</option><option value="onsite">Onsite</option><option value="wfh">WFH</option></select></div>
    {holidays[date] && <p>Holiday: {holidays[date].name}</p>}
    <div className="table"><table>
      <thead><tr><th>Mode ID</th><th>Name</th><th>Status</th><th>In</th><th>Out</th><th>Lunch</th><th>Snacks</th><th>Late / early (min)</th><th>Gross</th><th>Breaks</th><th>Net worked</th></tr></thead>
      <tbody>{rows.map(([id, r]) => <tr key={id}>
        <td>{displayEmployeeId(r.employeeId, r.workMode)}</td><td>{staff[r.uid]?.name}</td>
        <td><StatusBadge status={attendanceStatus(r, dayStartOf(now), now)} /></td><td>{formatTime(r.checkInAt)}</td><td>{formatTime(r.checkOutAt)}</td>
        <td>{breakDescription(r, "lunch")}</td><td>{breakDescription(r, "snacks")}</td>
        <td>{lateMinutes(r, holidays)} / {earlyMinutes(r, holidays)}</td>
        <td>{grossDuration(r, now)}</td><td>{breakDuration(r, now)}</td><td>{duration(r, now)}</td>
      </tr>)}</tbody></table>
      {!rows.length && <p>No attendance for this date.</p>}</div>
    <Exceptions />
  </>;
}
