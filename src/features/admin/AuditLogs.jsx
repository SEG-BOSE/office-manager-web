import useValue from "../../hooks/useValue";
import { formatDate, formatTime } from "../../utils/time";

export default function AuditLogs() {
  const logs = useValue("auditLogs");
  const staff = useValue("staff");
  if (!logs || !staff) return <p>Loading...</p>;

  const rows = Object.entries(logs).sort(([, a], [, b]) => b.at - a.at);
  const name = (id) => staff[id]?.name || id || "";

  return (
    <>
      <h1>Audit Logs</h1>
      <div className="table">
        <table>
          <thead><tr><th>When</th><th>Action</th><th>Done by</th><th>Related to</th></tr></thead>
          <tbody>
            {rows.map(([id, log]) => (
              <tr key={id}>
                <td>{formatDate(log.at)} {formatTime(log.at)}</td>
                <td>{log.action}</td>
                <td>{log.actorRole}</td>
                <td>{name(log.targetUid || log.details)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No actions recorded yet.</p>}
      </div>
    </>
  );
}
