import { useEffect, useState } from "react";
import { onValue, ref, update } from "firebase/database";
import { db } from "../../firebase";
import { audit } from "../../services/audit";

export default function EditEmployee({ person, onClose }) {
  const [form, setForm] = useState({
    name: person.name, phone: person.phone,
    designation: person.designation, departmentId: person.departmentId,
  });
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => onValue(ref(db, "departments"), (s) => setDepartments(Object.keys(s.val() || {}))), []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const updates = audit("employee-edit", person.uid);
    Object.entries(form).forEach(([k, v]) => (updates[`staff/${person.uid}/${k}`] = v.trim()));
    try {
      await update(ref(db), updates);
      onClose();
    } catch {
      setError("Could not save.");
    }
  }

  const options = [...new Set([form.departmentId, ...departments])];

  return (
    <form className="card" onSubmit={submit}>
      <h2>Edit employee</h2><p>{person.employeeId || "No ID"} · {person.email}</p>
      <label className="field-label">Name<input required maxLength={80} value={form.name} onChange={set("name")} /></label>
      <label className="field-label">Phone<input required maxLength={20} value={form.phone} onChange={set("phone")} /></label>
      <label className="field-label">Designation<input required maxLength={60} value={form.designation} onChange={set("designation")} /></label>
      <label className="field-label">Department<select value={form.departmentId} onChange={set("departmentId")}>
        {options.map((d) => <option key={d}>{d}</option>)}
      </select></label>
      {error && <p role="alert">{error}</p>}
      <button>Save</button>
      <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
    </form>
  );
}