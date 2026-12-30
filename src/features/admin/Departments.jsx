import { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { onValue, ref, update } from "firebase/database";
import { db } from "../../firebase";
import { audit } from "../../services/audit";

export default function Departments() {
  const [departments, setDepartments] = useState({});
  const [staff, setStaff] = useState({});
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => onValue(ref(db, "departments"), (s) => setDepartments(s.val() || {})), []);
  useEffect(() => onValue(ref(db, "staff"), (s) => setStaff(s.val() || {})), []);

  async function save(newName, oldName) {
    const value = newName?.trim();
    if (!value || Array.from(value).some((c) => ".#$[]/".includes(c))) return setMessage("Enter a name without . # $ [ ] /");
    if (departments[value]) return setMessage("That department already exists.");

    const updates = { [`departments/${value}`]: { name: value }, ...audit("department", value) };
    if (oldName) {
      updates[`departments/${oldName}`] = null;
      Object.entries(staff).forEach(([uid, s]) => {
        if (s.departmentId === oldName) updates[`staff/${uid}/departmentId`] = value;
      });
    }
    try {
      await update(ref(db), updates);
      setName("");
      setMessage("Saved.");
    } catch {
      setMessage("Could not save. Check the rules.");
    }
  }

  return (
    <>
      <div className="dashboard-heading"><h1>Departments</h1><p>Organize employees into teams.</p></div>
      <div className="panel directory-toolbar"><input aria-label="Department name" placeholder="New department" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />{" "}
      <button onClick={() => save(name)}>Add department</button></div>
      {message && <p role="status">{message}</p>}
      <div className="people-grid">{Object.keys(departments).map((d) => (
        <div className="panel" key={d}><span className="metric-icon tone-purple"><Building2 size={21} /></span>
          <div className="section-heading department-name"><h3>{d}</h3><button className="secondary-button" onClick={() => {
            const next = window.prompt("New name", d);
            if (next && next !== d) save(next, d);
          }}>Rename</button></div>
          <p>{Object.values(staff).filter((s) => s.departmentId === d).map((s) => s.name).join(", ") || "No employees"}</p>
        </div>
      ))}</div>
    </>
  );
}