import { dateKey, formatHours, HOUR } from "../utils/time";

export default function WeekHours({ stats }) {
  const progress = Math.min(100, Math.round(stats.gross / stats.target * 100));
  return (
    <section className="panel weekly-card">
      <div className="section-heading">
        <div><h2>Weekly hours</h2><p>{dateKey(stats.start)} — {dateKey(stats.end)}</p></div>
        <span className="mode-badge">{stats.provisional ? "Includes current shift" : "Recorded attendance"}</span>
      </div>
      <div className="hours-grid">
        <div><span>Gross hours</span><strong>{formatHours(stats.gross)}</strong></div>
        <div><span>Break time</span><strong>{formatHours(stats.breaks)}</strong></div>
        <div><span>Net worked</span><strong>{formatHours(stats.net)}</strong></div>
        <div><span>Standard target</span><strong>{stats.target / HOUR}h</strong></div>
      </div>
      <div className="section-heading progress-label"><b>Weekly progress</b><b>{progress}%</b></div>
      <progress max="100" value={progress} aria-label="Gross weekly hours progress" />
      <p>{progress}% of standard gross target · {formatHours(stats.scheduled)} scheduled this week after holidays and approved leave.</p>
      {stats.missing > 0 && <p role="status">{stats.missing} missing checkout(s) excluded until resolved.</p>}
    </section>
  );
}
