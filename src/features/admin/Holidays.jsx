import { useState } from "react";
import { ref, update } from "firebase/database";
import { db } from "../../firebase";
import useValue from "../../hooks/useValue";
import { audit } from "../../services/audit";

export default function Holidays() {
  const holidays = useValue("holidays") || {};
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  async function save(day, value) {
    try {
      await update(ref(db), { [`holidays/${day}`]: value, ...audit("holiday", day) });
      setMessage("Saved.");
    } catch {
      setMessage("Could not save.");
    }
  }

  return (
    <>
      <div className="dashboard-heading"><h1>Holidays</h1><p>Sunday is the weekly holiday.</p></div>
      <div className="panel directory-toolbar"><input aria-label="Holiday date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />{" "}
      <input aria-label="Holiday name" placeholder="Holiday name" value={name} onChange={(e) => setName(e.target.value)} />{" "}
      <button onClick={() => date && name.trim() && save(date, { name: name.trim() })}>Save holiday</button></div>
      {message && <p role="status">{message}</p>}
      <div className="table">
        <table>
          <thead><tr><th>Date</th><th>Holiday</th><th>Actions</th></tr></thead>
          <tbody>
            {Object.keys(holidays).sort().map((d) => (
              <tr key={d}>
                <td>{d}</td><td>{holidays[d].name}</td>
                <td>
                  <button onClick={() => { setDate(d); setName(holidays[d].name); }}>Edit</button>
                  <button className="danger-outline" onClick={() => window.confirm(`Delete ${holidays[d].name}?`) && save(d, null)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}