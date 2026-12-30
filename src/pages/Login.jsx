import { useState } from "react";
import AuthFrame from "../components/AuthFrame";
import { Link, Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { login, resetPassword, errorMessage } from "../services/authService";

export default function Login() {
  const { user, role, loading, notice, setNotice } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${role}`} replace />;

  async function run(action, success = "") {
    setBusy(true);
    setNotice("");
    try {
      await action();
      if (success) setNotice(success);
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    run(() => login(email, password));
  }

  return (
    <AuthFrame><section className="card">
      <h1>Welcome back</h1><p className="auth-intro">Sign in to your Office Manager workspace.</p>
      <form onSubmit={submit}>
        <label className="field-label">Email address<input type="email" autoComplete="email" placeholder="you@company.com" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field-label">Password<input type="password" autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button type="submit" disabled={busy || loading}>{busy || loading ? "Please wait..." : "Sign in"}</button>
      </form>
      <button className="link" disabled={busy} onClick={() =>
        email ? run(() => resetPassword(email), "If that email is registered, a reset link has been sent.")
              : setNotice("Type your email first.")}>
        Forgot password?
      </button>
      {notice && <p role="alert">{notice}</p>}
      <p className="auth-link">New to Office Manager? <Link to="/register">Register as employee</Link></p>
    </section></AuthFrame>
  );
}