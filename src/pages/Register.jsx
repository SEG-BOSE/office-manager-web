import { useState } from "react";
import AuthFrame from "../components/AuthFrame";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { registerEmployee, errorMessage } from "../services/authService";

const fields = [
  ["name", "Full name", "text"], ["email", "Email", "email"],
  ["password", "Password", "password"], ["phone", "Phone number", "tel"],
  ["departmentId", "Department", "text"], ["designation", "Designation", "text"],
];

export default function Register() {
  const { setNotice } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await registerEmployee(form);
      setNotice("Your account is waiting for admin approval.");
      navigate("/login");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthFrame><section className="card">
      <h1>Create your account</h1><p className="auth-intro">Register as an employee. Your administrator will review your request.</p>
      <form onSubmit={submit}>
        {fields.map(([key, label, type]) => (
          <label className="field-label" key={key}>{label}<input type={type} placeholder={label} required
            maxLength={key === "phone" ? 20 : 60}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
        ))}
        <button type="submit" disabled={busy}>{busy ? "Please wait..." : "Register"}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <p className="auth-link">Already registered? <Link to="/login">Back to login</Link></p>
    </section></AuthFrame>
  );
}