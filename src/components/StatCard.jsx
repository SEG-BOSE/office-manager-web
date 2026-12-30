export default function StatCard({ label, value = "—", icon: Icon, tone = "blue", detail }) {
  return (
    <div className="stat metric-card">
      <div className="metric-heading"><p>{label}</p>{Icon && <span className={`metric-icon tone-${tone}`}><Icon size={20} /></span>}</div>
      <strong>{value}</strong>
      {detail && <span className="metric-detail">{detail}</span>}
    </div>
  );
}
