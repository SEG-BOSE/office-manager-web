import { useState } from "react";
import { ref, set } from "firebase/database";
import { db } from "../../firebase";
import useValue, { useValueResult } from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import { activeBreak, BREAK_TYPES, dayStartOf, displayEmployeeId, formatTime, lateMinutes, modeLabel, shiftEnd } from "../../utils/time";
import { distance, OFFICE } from "../../utils/geo";
import { approvedEmployee, freshPosition } from "../../utils/liveLocation";
import EmployeeMap from "./EmployeeMap";
import { Search, Crosshair, ShieldCheck, MapPin } from "lucide-react";
import Avatar from "../../components/Avatar";
import StatusBadge from "../../components/StatusBadge";

const colors = { onsite: "#0b967e", wfh: "#5365e6" };
export default function LiveMap() {
  const { value: staff, error: staffError } = useValueResult("staff");
  const { value: records, error: recordsError } = useValueResult("attendance");
  const { value: live, error: locationError } = useValueResult("liveLocations");
  const holidays = useValue("holidays") || {};
  const radius = useValue("settings/office")?.radius || 100;
  const now = useServerNow();
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("");
  const [state, setState] = useState("");
  const [focus, setFocus] = useState(null);
  const [newRadius, setNewRadius] = useState("");
  const [message, setMessage] = useState("");

  if (staffError || recordsError || locationError) return <p role="alert">{staffError || recordsError || locationError}</p>;
  if (!staff || !records || !live) return <p>Loading live employee locations...</p>;
  const today = dayStartOf(now);
  const current = new Map();
  Object.entries(records).forEach(([id, r]) => {
    if (r.dayStart !== today || !approvedEmployee(staff[r.uid])) return;
    if (!current.has(r.uid) || current.get(r.uid).checkInAt < r.checkInAt) current.set(r.uid, { ...r, id });
  });
  const all = [...current.values()].map((r) => {
    const s = staff[r.uid];
    const gps = live[r.uid];
    const position = freshPosition(r, gps, s, now);
    const breakType = activeBreak(r);
    const metres = position ? distance(OFFICE, position) : null;
    const employeeId = displayEmployeeId(r.employeeId, r.workMode);
    let status = "Awaiting location";
    if (r.checkOutAt) status = "Checked out";
    else if (breakType) status = `On ${BREAK_TYPES[breakType].toLowerCase()} break`;
    else if (now >= shiftEnd(today)) status = "Shift ended";
    else if (r.shareLocation !== true) status = "Not sharing";
    else if (position) status = "Live";
    const outside = position && r.workMode === "onsite" && metres > radius;
    return {
      uid: r.uid, name: s.name || "Employee", employeeId, baseId: r.employeeId, mode: r.workMode, status,
      position, color: colors[r.workMode] || "#64748b",
      details: [
        employeeId, s.name || "Employee", s.departmentId || "", `Mode: ${modeLabel(r.workMode)}`,
        `Status: ${status}`, `Check-in: ${formatTime(r.checkInAt)} (${lateMinutes(r, holidays)} min late)`,
        position ? `Last update: ${formatTime(gps.updatedAt)}` : "No fresh shared location",
        position ? `GPS accuracy: ${Math.round(gps.accuracy)} m` : "",
        outside ? `Outside office geofence (${metres} m)` : "",
      ].filter(Boolean).join("\n"),
    };
  });
  // No location history or checkout coordinates are plotted. Only fresh opt-in sessions.
  const people = all.filter((p) => `${p.name} ${p.employeeId} ${p.baseId}`.toLowerCase().includes(search.trim().toLowerCase()) &&
    (!mode || p.mode === mode) && (!state || (state === "Live" ? Boolean(p.position) : p.status === state)));
  const statuses = ["Live", "Awaiting location", "On lunch break", "On snacks break", "Not sharing", "Shift ended", "Checked out"];
  async function saveRadius() {
    if (!(Number(newRadius) >= 10 && Number(newRadius) <= 5000)) return setMessage("Enter a radius from 10 to 5000 metres.");
    try { await set(ref(db, "settings/office/radius"), Number(newRadius)); setNewRadius(""); setMessage("Saved."); }
    catch { setMessage("Could not save radius."); }
  }
  const liveCount = all.filter(p => p.position).length;
  return <>
    <div className="dashboard-heading section-heading"><div><h1>Live locations</h1><p>Current employee locations during active shifts.</p></div><span className="live-indicator"><i />{liveCount} sharing live</span></div>
    <div className="privacy-banner"><ShieldCheck size={22} /><div><b>Consent-based location sharing</b><span>Only fresh, opted-in locations are shown. Sharing pauses on breaks, checkout, when the app is hidden, offline, or after shift hours.</span></div></div>
    <div className="panel directory-toolbar map-filters">
      <div className="search-input"><Search size={18} /><input aria-label="Search employees" placeholder="Search employee name or ID" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <select aria-label="Filter work mode" value={mode} onChange={(e) => setMode(e.target.value)}><option value="">All modes</option><option value="onsite">Onsite</option><option value="wfh">WFH</option></select>
      <select aria-label="Filter status" value={state} onChange={(e) => setState(e.target.value)}><option value="">All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
    </div>
    <div className="map-workspace">
      <EmployeeMap people={people} radius={radius} focus={focus} />
      <section className="panel location-roster"><div className="section-heading"><div><h2>Team locations</h2><p>{people.length} today · {people.filter(p => p.position).length} live</p></div><MapPin size={20} /></div>
        <div className="calendar-legend"><span style={{ color: colors.onsite }}>● Onsite</span><span style={{ color: colors.wfh }}>● WFH</span></div>
        <div className="roster-list">
          {people.map(p => <article className="roster-item" key={p.uid}><div className="person-cell"><Avatar name={p.name} /><div><b>{p.name}</b><small style={{color:p.color}}>{p.employeeId}</small></div></div><div className="roster-actions"><StatusBadge status={p.status} /><button className="secondary-button" disabled={!p.position} onClick={() => setFocus({ uid: p.uid })}><Crosshair size={15} /> Locate</button></div></article>)}
          {!people.length && <div className="empty-state"><MapPin size={28} /><b>No matching employees</b><p>Try changing the filters.</p></div>}
        </div>
      </section>
    </div>
    <section className="panel geofence-panel"><div className="section-heading"><div><h2>Office geofence</h2><p>Current radius: {radius} m. Remote workers are not restricted to this circle.</p></div><div className="action-row"><input aria-label="New radius in metres" type="number" min="10" max="5000" placeholder="New radius (m)" value={newRadius} onChange={(e) => setNewRadius(e.target.value)} /><button onClick={saveRadius}>Save radius</button></div></div>{message && <p role="status">{message}</p>}</section>
  </>;
}
