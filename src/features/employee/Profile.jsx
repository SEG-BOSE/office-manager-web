import { useState } from "react";
import Avatar from "../../components/Avatar";
import { ref, set } from "firebase/database";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";

export default function Profile() {
  const { user, profile } = useAuth();
  const [phone, setPhone] = useState(profile.phone);
  const [message, setMessage] = useState("");

  async function save(e) {
    e.preventDefault();
    try {
      await set(ref(db, `staff/${user.uid}/phone`), String(phone || "").trim());
      setMessage("Saved.");
    } catch {
      setMessage("Could not save.");
    }
  }

  return (
    <><div className="dashboard-heading"><h1>My profile</h1><p>View your account and update your contact information.</p></div>
    <section className="panel profile-page-banner"><Avatar name={profile.name} size="large" /><div><h2>{profile.name}</h2><p>{profile.employeeId} · {profile.designation} · {profile.departmentId}</p><p>{profile.email}</p></div></section>
    <form className="card" onSubmit={save}>
      <h2>Contact information</h2>
      <label className="field-label">Phone number<input required type="tel" maxLength={20} value={phone || ""} onChange={(e) => setPhone(e.target.value)} /></label>
      <button>Update phone</button>
      {message && <p role="status">{message}</p>}
    </form></>
  );
}