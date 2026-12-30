import { useState } from "react";
import { ref, serverTimestamp, set } from "firebase/database";
import { db } from "../../firebase";
import useValue from "../../hooks/useValue";
import { distance, OFFICE } from "../../utils/geo";

export default function ExceptionRequest({ id, record, uid }) {
  const radius = useValue("settings/office")?.radius || 100;
  const request = useValue(`geofenceExceptions/${id}`);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const metres = record?.checkInLocation ? distance(OFFICE, record.checkInLocation) : null;

  if (record.workMode !== "onsite" || !request) return null;
  if (metres === null) return <p>Onsite location was not verified. Your attendance is still recorded.</p>;
  if (metres <= radius) return null;
  if (request.status) return <p>Exception request: <b>{request.status}</b> {request.remarks}</p>;

  async function submit(e) {
    e.preventDefault();
    if (!reason.trim()) return;
    try {
      await set(ref(db, `geofenceExceptions/${id}`), {
        uid, reason: reason.trim(), status: "pending", createdAt: serverTimestamp(),
      });
    } catch {
      setError("Could not send the request.");
    }
  }

  return (
    <form className="stat" onSubmit={submit}>
      <p>You checked in {metres} m from the office, so this is not verified onsite.</p>
      <input required maxLength={300} placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
      <button>Request exception</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}