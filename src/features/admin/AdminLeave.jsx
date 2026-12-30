import { useState } from "react";
import { push, ref, serverTimestamp, set, update } from "firebase/database";
import { db } from "../../firebase";
import useValue from "../../hooks/useValue";
import { audit } from "../../services/audit";
import { TYPES, leaveDays, overlaps, used } from "../../utils/leave";

export default function AdminLeave() {
  const requests = useValue("leaveRequests") || {};
  const balances = useValue("leaveBalances") || {};
  const staff = useValue("staff") || {};
  const holidays = useValue("holidays") || {};
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const all = Object.entries(requests).map(([id, r]) => ({ id, ...r }))
    .sort((a, b) => b.createdAt - a.createdAt);
  const shown = all.filter((r) => !selected || r.uid === selected);

  async function decide(r, status) {
    const clash = all.some((x) => x.id !== r.id && x.uid === r.uid && x.status === "approved" && overlaps(x, r));
    if (status === "approved" && clash) return setMessage("This overlaps leave already approved.");
    const remarks = window.prompt("Remarks (optional)", "");
    if (remarks === null) return;
    const path = `leaveRequests/${r.id}`;
    try {
      await update(ref(db), {
        [`${path}/status`]: status, [`${path}/remarks`]: remarks, [`${path}/actionAt`]: serverTimestamp(),
        [`notifications/${r.uid}/${push(ref(db, `notifications/${r.uid}`)).key}`]: {
          title: "Leave request", message: `Your leave from ${r.startDate} was ${status}.`,
          createdAt: serverTimestamp(), read: false, relatedId: r.id,
        },
        ...audit(`leave-${status}`, r.id),
      });
      setMessage("Saved.");
    } catch {
      setMessage("Could not save.");
    }
  }

  async function saveBalance(type, value) {
    if (value === "") return;
    try {
      await set(ref(db, `leaveBalances/${selected}/${type}`), Number(value));
      setMessage("Balance saved.");
    } catch {
      setMessage("Could not save. Use 0 to 365.");
    }
  }

  return (
    <>
      <h1>Leave Management</h1>
      <select value={selected} onChange={(e) => setSelected(e.target.value)}>
        <option value="">All employees</option>
        {Object.entries(staff).map(([uid, s]) => <option key={uid} value={uid}>{s.name}</option>)}
      </select>
      {message && <p role="status">{message}</p>}
      {selected && (
        <div className="grid" key={selected}>
          {TYPES.filter((t) => t !== "Unpaid").map((t) => {
            const allowed = balances[selected]?.[t];
            const taken = used(shown, t, holidays);
            return (
              <label className="stat" key={t}>{t}: days per year
                <input type="number" min="0" max="365" step="0.5" key={allowed} defaultValue={allowed}
                  onBlur={(e) => saveBalance(t, e.target.value)} />
                <p>Used {taken}{allowed !== undefined && `, left ${allowed - taken}`}</p>
              </label>
            );
          })}
        </div>
      )}
      <div className="table">
        <table>
          <thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th><th>Remarks</th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>{staff[r.uid]?.name}</td><td>{r.type}</td><td>{r.startDate}</td><td>{r.endDate}</td>
                <td>{leaveDays(r, holidays)}</td><td>{r.reason}</td>
                <td>{r.status}{" "}
                  {r.status === "pending" && ["approved", "rejected"].map((s) => (
                    <button key={s} onClick={() => decide(r, s)}>{s === "approved" ? "approve" : "reject"}</button>
                  ))}
                </td>
                <td>{r.remarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p>No leave requests.</p>}
      </div>
    </>
  );
}
