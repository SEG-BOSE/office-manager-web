export default function StatusBadge({ status = "Unknown" }) {
  const key = status.toLowerCase();
  const tone = /^(active|approved|completed|live|checked in|working)/.test(key) ? "green" :
    /pending|break|awaiting|late|leave/.test(key) ? "amber" :
    /missing|rejected|disabled/.test(key) ? "red" : "neutral";
  return <span className={`status-badge tone-${tone}`}><i />{status}</span>;
}
