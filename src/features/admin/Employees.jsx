import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { db } from "../../firebase";
import { manageEmployee } from "../../services/adminService";
import EditEmployee from "./EditEmployee";
import { Search, LayoutGrid, List, Users, Mail, Phone, Building2, Pencil } from "lucide-react";
import Avatar from "../../components/Avatar";
import StatusBadge from "../../components/StatusBadge";

export default function Employees() {
  const [list, setList] = useState(null);
  const [view, setView] = useState("grid");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(null);

  useEffect(() => onValue(ref(db, "staff"),
    (snap) => setList(Object.entries(snap.val() || {}).map(([uid, s]) => ({ uid, ...s }))),
    () => setMessage("Could not load employees.")), []);

  async function act(person, action) {
    if (!window.confirm(`${action} ${person.name}?`)) return;
    setBusy(person.uid);
    setMessage("");
    try {
      await manageEmployee(person.uid, action);
      setMessage("Saved.");
    } catch (error) {
      setMessage(error.message);
    }
    setBusy("");
  }

  const shown = (list || []).filter((s) =>
    (filter === "all" || s.status === filter) &&
    `${s.name} ${s.email} ${s.departmentId} ${s.employeeId || ""}`.toLowerCase().includes(search.toLowerCase()));

  const buttons = (s) => {
    if (s.status === "pending") return ["approve", "reject"];
    if (s.status === "rejected") return ["approve"];
    if (s.status === "disabled") return ["reactivate"];
    return s.employeeId ? ["disable"] : ["approve", "disable"];
  };

  function actions(s) {
    return <div className="employee-actions"><button className="secondary-button" onClick={() => setEditing(s)}><Pencil size={15} /> Edit</button>
      {buttons(s).map((a) => <button className={a === "reject" || a === "disable" ? "danger-outline" : ""} key={a} disabled={busy === s.uid} onClick={() => act(s, a)}>{a[0].toUpperCase() + a.slice(1)}</button>)}</div>;
  }
  return <>
    <div className="dashboard-heading section-heading"><div><h1>Employees</h1><p>Manage team profiles, approvals and access.</p></div><span className="date-chip"><Users size={18} />{list?.length || 0} accounts</span></div>
    {editing && <div className="edit-area"><EditEmployee key={editing.uid} person={editing} onClose={() => setEditing(null)} /></div>}
    <div className="panel directory-toolbar">
      <div className="search-input"><Search size={18} /><input aria-label="Search employee directory" placeholder="Search name, email, department or ID" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <select aria-label="Filter employee status" value={filter} onChange={(e) => setFilter(e.target.value)}>
        {["all", "pending", "active", "rejected", "disabled"].map((v) => <option key={v} value={v}>{v === "all" ? "All statuses" : v[0].toUpperCase() + v.slice(1)}</option>)}
      </select>
      <div className="view-switch" aria-label="Directory layout">
        <button aria-label="Card view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><LayoutGrid size={19} /></button>
        <button aria-label="Table view" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={19} /></button>
      </div>
    </div>
    {message && <p role="status" className="panel">{message}</p>}
    <div className="directory-count">{list ? `Showing ${shown.length} of ${list.length} accounts` : "Loading accounts…"}</div>
    {list && !shown.length && <div className="panel empty-state"><Users size={34} /><b>No matching accounts</b><p>Try another search or status.</p></div>}
    {view === "grid" ? <div className="people-grid">{shown.map(s => <article className="panel person-card" key={s.uid}>
      <div className="person-card-banner"><span>{s.employeeId || "ID pending"}</span><StatusBadge status={s.status || "Unknown"} /></div>
      <div className="person-card-head"><Avatar name={s.name} size="large" /><div><h2>{s.name || "Employee"}</h2><p>{s.designation || "No designation"}</p></div></div>
      <div className="profile-details">
        <div><Building2 size={16} /><span>{s.departmentId || "No department"}</span></div>
        <div><Mail size={16} /><span>{s.email || "—"}</span></div>
        <div><Phone size={16} /><span>{s.phone || "—"}</span></div>
      </div>
      {actions(s)}
    </article>)}</div> : <div className="table"><table><thead><tr><th>Employee</th><th>Designation / department</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{shown.map(s => <tr key={s.uid}><td><div className="person-cell"><Avatar name={s.name} /><div><b>{s.name}</b><small>{s.employeeId || "No ID"}</small></div></div></td><td>{s.designation}<br/><small>{s.departmentId}</small></td><td>{s.email}</td><td>{s.phone}</td><td><StatusBadge status={s.status || "Unknown"} /></td><td>{actions(s)}</td></tr>)}</tbody>
    </table></div>}
  </>;
}
