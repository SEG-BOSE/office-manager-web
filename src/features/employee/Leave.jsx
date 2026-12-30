import { useEffect, useState } from "react";
import { equalTo, onValue, orderByChild, push, query, ref, serverTimestamp, set } from "firebase/database";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import useValue from "../../hooks/useValue";
import { TYPES, leaveDays, overlaps, today, used } from "../../utils/leave";

const empty = { type: "Casual", startDate: "", endDate: "", reason: "" };

export default function Leave() {
  const { user } = useAuth();
  const holidays = useValue("holidays") || {};
  const balances = useValue(`leaveBalances/${user.uid}`) || {};
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const half = form.type === "Half day";

  useEffect(() => onValue(
    query(ref(db, "leaveRequests"), orderByChild("uid"), equalTo(user.uid)),
    (s) => setRequests(Object.entries(s.val() || {}).map(([id, r]) => ({ id, ...r }))
      .sort((a, b) => b.createdAt - a.createdAt)),
    () => setMessage("Could not load leave. Check the rules.")), [user.uid]);

  const change = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const request = { ...form, reason: form.reason.trim(), endDate: half ? form.startDate : form.endDate };
    if (!request.reason) return setMessage("Enter a reason.");
    if (request.endDate < request.startDate) return setMessage("End date is before start date.");
    if (!leaveDays(request, holidays)) return setMessage("Those dates are all holidays.");
    if (requests.some((r) => r.status !== "rejected" && overlaps(r, request)))
      return setMessage("You already have leave on those dates.");
    setBusy(true);
    try {
      await set(push(ref(db, "leaveRequests")), {
        ...request, uid: user.uid, status: "pending", createdAt: serverTimestamp(),
      });
      setForm(empty);
      setMessage("Request sent.");
    } catch {
      setMessage("Could not send the request.");
    }
    setBusy(false);
  }

  return (
    <>
      <h1>Leave Management</h1>
      <div className="grid">
        {TYPES.filter((t) => t !== "Unpaid").map((t) => (
          <div className="stat" key={t}>
            <p>{t} balance</p>
            <strong>{balances[t] === undefined ? "Not set" : balances[t] - used(requests, t, holidays)}</strong>
          </div>
        ))}
      </div>
      <form className="card" onSubmit={submit}>
        <select value={form.type} onChange={change("type")}>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <label>{half ? "Date" : "Start date"}
          <input type="date" required min={today()} value={form.startDate} onChange={change("startDate")} />
        </label>
        {!half && (
          <label>End date
            <input type="date" required min={form.startDate || today()} value={form.endDate} onChange={change("endDate")} />
          </label>
        )}
        <input required maxLength={300} placeholder="Reason" value={form.reason} onChange={change("reason")} />
        <button disabled={busy}>Apply for leave</button>
        {message && <p role="status">{message}</p>}
      </form>
      <div className="table">
        <table>
          <thead><tr><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th><th>Remarks</th></tr></thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>{r.type}</td><td>{r.startDate}</td><td>{r.endDate}</td><td>{leaveDays(r, holidays)}</td>
                <td>{r.reason}</td><td>{r.status}</td><td>{r.remarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
