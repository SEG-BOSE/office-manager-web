import { useState } from "react";
import { push, ref, serverTimestamp, update } from "firebase/database";
import { db } from "../../firebase";
import useValue from "../../hooks/useValue";
import { audit } from "../../services/audit";
import { distance, OFFICE } from "../../utils/geo";
import { formatDate, formatTime } from "../../utils/time";

export default function Exceptions() {
  const records = useValue("attendance") || {};
  const staff = useValue("staff") || {};
  const requests = useValue("geofenceExceptions") || {};
  const radius = useValue("settings/office")?.radius || 100;
  const [error, setError] = useState("");

  async function decide(id, uid, status) {
    const remarks = window.prompt("Remarks (optional)", "");
    if (remarks === null) return;
    const path = `geofenceExceptions/${id}`;
    try {
      await update(ref(db), {
        [`${path}/status`]: status, [`${path}/remarks`]: remarks, [`${path}/actionAt`]: serverTimestamp(),
        [`notifications/${uid}/${push(ref(db, `notifications/${uid}`)).key}`]: {
          title: "Geofence exception", message: `Your request was ${status}.`,
          createdAt: serverTimestamp(), read: false, relatedId: id,
        },
        ...audit(`exception-${status}`, id),
      });
    } catch {
      setError("Could not save.");
    }
  }

  const rows = Object.entries(records).filter(([, r]) =>
    r.workMode === "onsite" && r.checkInLocation && distance(OFFICE, r.checkInLocation) > radius);

  return (
    <>
      <h2>Geofence exceptions</h2>
      {error && <p role="alert">{error}</p>}
      <div className="table">
        <table>
          <thead><tr><th>Employee</th><th>Check-in</th><th>Location</th><th>Distance</th><th>Reason</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map(([id, r]) => {
              const q = requests[id];
              const { lat, lng } = r.checkInLocation;
              return (
                <tr key={id}>
                  <td>{staff[r.uid]?.name} ({r.employeeId})</td>
                  <td>{formatDate(r.checkInAt)} {formatTime(r.checkInAt)}</td>
                  <td>{lat.toFixed(5)}, {lng.toFixed(5)}</td>
                  <td>{distance(OFFICE, r.checkInLocation)} m</td>
                  <td>{q?.reason || "No request"}</td>
                  <td>{q?.status || "unverified"}{" "}
                    {q?.status === "pending" && ["approved", "rejected"].map((s) => (
                      <button key={s} onClick={() => decide(id, r.uid, s)}>{s === "approved" ? "approve" : "reject"}</button>
                    ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p>No outside-geofence check-ins.</p>}
      </div>
    </>
  );
}