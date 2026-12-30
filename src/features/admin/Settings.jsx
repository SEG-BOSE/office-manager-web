import { useState } from "react";
import { ref, update } from "firebase/database";
import { db } from "../../firebase";
import useValue from "../../hooks/useValue";
import { audit } from "../../services/audit";
import { OFFICE } from "../../utils/geo";

export default function Settings() {
  const radius = useValue("settings/office")?.radius || 100;
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");

  async function save(e) {
    e.preventDefault();
    try {
      await update(ref(db), { "settings/office/radius": Number(value), ...audit("geofence-radius", value) });
      setValue("");
      setMessage("Saved.");
    } catch {
      setMessage("Could not save.");
    }
  }

  return (
    <form className="card" onSubmit={save}>
      <h1>Settings</h1>
      <p>Office: {OFFICE.lat}, {OFFICE.lng}</p>
      <p>Hours: 9:00 AM to 5:00 PM IST · Monday–Saturday · 48 gross hours per week</p>
      <p>Current radius: {radius} m</p>
      <input type="number" required min="10" max="5000" placeholder="New radius" value={value} onChange={(e) => setValue(e.target.value)} />
      <button>Save</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}