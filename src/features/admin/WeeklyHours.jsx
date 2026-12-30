import { useState } from "react";
import useValue from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import { dateKey, dayStartOf, weekStartOf, DAY, formatHours, weekStats } from "../../utils/time";

export default function WeeklyHours() {
  const now = useServerNow();
  const [date, setDate] = useState(() => dateKey(dayStartOf(now)));
  const [search, setSearch] = useState("");
  const attendance = useValue("attendance");
  const staff = useValue("staff");
  const holidays = useValue("holidays");
  const leaves = useValue("leaveRequests");
  if (!attendance || !staff || !holidays || !leaves) return <p>Loading weekly hours...</p>;
  const day = Date.parse(date || dateKey(dayStartOf(now)));
  const start = weekStartOf(day);
  const records = Object.values(attendance);
  const allLeaves = Object.values(leaves);
  const rows = Object.entries(staff).filter(([, s]) => s.approved && s.role === "employee" && s.status !== "disabled" &&
    `${s.name} ${s.employeeId}`.toLowerCase().includes(search.toLowerCase())).map(([uid, s]) => {
    const stats = weekStats(records.filter((r) => r.uid === uid), day, now, holidays, allLeaves.filter((l) => l.uid === uid));
    return { uid, name: s.name, id: s.employeeId, ...stats };
  });
  return <>
    <h1>Weekly hours</h1><p>Monday–Saturday · 9 AM–5 PM IST · Standard target: 48 gross hours. Net work excludes lunch and snacks breaks.</p>
    <div className="action-row"><label className="field-label">Select any date in the week<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <input placeholder="Search by name or ID" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
    <h2>{dateKey(start)} — {dateKey(start + 6 * DAY)}</h2>
    <div className="table"><table><thead><tr><th>Employee ID</th><th>Name</th><th>Days recorded</th><th>Gross</th><th>Breaks</th><th>Net worked</th><th>Standard target</th><th>Adjusted schedule</th><th>Progress</th><th>Missing checkout</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.uid}><td>{r.id || "—"}</td><td>{r.name}</td><td>{r.days}</td><td>{formatHours(r.gross)}{r.provisional ? "*" : ""}</td>
        <td>{formatHours(r.breaks)}</td><td>{formatHours(r.net)}</td><td>48h</td><td>{formatHours(r.scheduled)}</td>
        <td><progress max="100" value={Math.min(100, r.gross / r.target * 100)} aria-label="Weekly gross progress" /><br />{Math.round(r.gross / r.target * 100)}%</td><td>{r.missing}</td></tr>)}</tbody></table>
      {!rows.length && <p>No employees match this search.</p>}
    </div><p>* Includes a provisional current-shift total. Missing checkouts from earlier days are excluded until resolved.</p>
  </>;
}
