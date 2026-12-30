import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { ArrowRight, CalendarDays, Users, UserCheck, Clock, Coffee, Building2, House, AlertCircle, MapPin, ClipboardList, CalendarCheck } from "lucide-react";
import Chart from "chart.js/auto";
import useValue from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import { useAuth } from "../../context/AuthContext";
import StatCard from "../../components/StatCard";
import Avatar from "../../components/Avatar";
import StatusBadge from "../../components/StatusBadge";
import { DAY, dateKey, dayStartOf, lateMinutes, activeBreak, shiftEnd, formatTime, attendanceStatus, modeLabel, displayEmployeeId } from "../../utils/time";
import { approvedEmployee } from "../../utils/liveLocation";

function AttendanceChart({ all, day }) {
  const canvas = useRef(null);
  const days = Array.from({ length: 7 }, (_, i) => day - (6 - i) * DAY);
  const counts = (mode) => days.map(d => new Set(all.filter(r => r.dayStart === d && r.checkInAt && r.workMode === mode).map(r => r.uid)).size);
  const chartData = JSON.stringify({
    labels: days.map(d => new Date(d).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })),
    datasets: [
      { label: "Onsite", data: counts("onsite"), backgroundColor: "#5265e8", borderRadius: 6, borderSkipped: false, maxBarThickness: 30 },
      { label: "WFH", data: counts("wfh"), backgroundColor: "#2cb9a5", borderRadius: 6, borderSkipped: false, maxBarThickness: 30 },
    ],
  });
  useEffect(() => {
    const chart = new Chart(canvas.current, {
      type: "bar",
      data: JSON.parse(chartData),
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: "#77839a", maxRotation: 0, autoSkip: true } },
          y: { beginAtZero: true, suggestedMax: 4, ticks: { color: "#77839a", precision: 0 }, border: { display: false }, grid: { color: "#edf0f5" } },
        },
      },
    });
    return () => chart.destroy();
  }, [chartData]);
  return <section className="panel chart-panel">
    <div className="section-heading"><div><h2>Attendance overview</h2><p>Daily check-ins · last 7 days</p></div><Link className="text-link" to="/admin/reports">Reports <ArrowRight size={15} /></Link></div>
    <div className="chart-legend"><span><i className="swatch onsite" />Onsite</span><span><i className="swatch remote" />Work from home</span></div>
    <div className="attendance-chart"><canvas ref={canvas} role="img" aria-label="Daily unique employees checked in by work mode over the last seven days" /></div>
    {!all.some(r => days.includes(r.dayStart) && r.checkInAt) && <p className="muted empty-note">No check-ins recorded in this period.</p>}
  </section>;
}

export default function AdminDashboard() {
  const { profile } = useAuth();
  const now = useServerNow();
  const staff = useValue("staff");
  const records = useValue("attendance");
  const holidays = useValue("holidays");
  const leaves = useValue("leaveRequests");
  if (!staff || !records || !holidays || !leaves) return <div className="panel loading-panel">Loading dashboard…</div>;
  const people = Object.values(staff).filter(s => s.role === "employee");
  const approved = people.filter(approvedEmployee).length;
  const all = Object.values(records);
  const day = dayStartOf(now), date = dateKey(day);
  const onLeave = new Set(Object.values(leaves).filter(l => l.status === "approved" && l.type !== "Half day" && l.startDate <= date && l.endDate >= date).map(l => l.uid)).size;
  const today = [...new Map(all.filter(r => r.dayStart === day && r.checkInAt).sort((a, b) => a.checkInAt - b.checkInAt).map(r => [r.uid,r])).values()];
  const open = today.filter(r => !r.checkOutAt);
  const current = now < shiftEnd(day) ? open.filter(r => approvedEmployee(staff[r.uid])) : [];
  const working = current.filter(r => !activeBreak(r)).length;
  const onBreak = current.filter(r => activeBreak(r)).length;
  const onsite = current.filter(r => r.workMode === "onsite").length;
  const wfh = current.filter(r => r.workMode === "wfh").length;
  const members = onsite + wfh;
  const pending = people.filter(s => s.status === "pending").length;
  const pendingLeave = Object.values(leaves).filter(l => l.status === "pending").length;
  const late = today.filter(r => lateMinutes(r, holidays) > 0).length;
  const missing = all.filter(r => r.dayStart < day && !r.checkOutAt).length;
  const awaiting = now >= shiftEnd(day) ? open.length : 0;
  const reviewItems = [
    { label: "Employee approvals", count: pending, icon: Users, link: "/admin/employees" },
    { label: "Leave requests", count: pendingLeave, icon: CalendarDays, link: "/admin/leave" },
    { label: "Missing checkouts", count: missing, icon: AlertCircle, link: "/admin/reports" },
    { label: "Awaiting checkout", count: awaiting, icon: Clock, link: "/admin/attendance" },
  ];
  return <>
    <div className="dashboard-heading section-heading">
      <div><h1>Welcome{profile?.name ? ", " + profile.name.split(" ")[0] : ""}</h1><p>Here’s what’s happening across your team today.</p></div>
      <div className="date-chip"><CalendarDays size={18} />{new Date(now).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</div>
    </div>
    <div className="metric-grid">
      <StatCard label="Total employees" value={people.length} icon={Users} detail={`${approved} approved · ${pending} pending`} />
      <StatCard label="Present today" value={today.length} icon={UserCheck} tone="green" detail={`${late} late arrival${late === 1 ? "" : "s"}`} />
      <StatCard label="Working now" value={working} icon={Clock} tone="purple" detail={`${onBreak} on break`} />
      <StatCard label="On leave today" value={onLeave} icon={CalendarCheck} tone="amber" detail="Approved full-day leave" />
    </div>
    <div className="dashboard-grid">
      <AttendanceChart all={all} day={day} />
      <section className="panel mode-panel">
        <div className="section-heading"><div><h2>Work modes</h2><p>Currently open shifts</p></div><MapPin size={20} className="muted" /></div>
        <div className="mode-donut" role="img" aria-label={`${onsite} onsite, ${wfh} remote`} style={{ "--onsite-share": `${members ? onsite / members * 100 : 0}%`, "--remote-share": `${members ? 100 : 0}%` }}><div><strong>{members}</strong><span>Team members</span></div></div>
        <div className="mode-row"><span className="metric-icon tone-blue"><Building2 size={18} /></span><div><b>Onsite</b><small>Reported mode, not verified</small></div><strong>{onsite}</strong></div>
        <div className="mode-row"><span className="metric-icon tone-green"><House size={18} /></span><div><b>Work from home</b><small>Remote shifts</small></div><strong>{wfh}</strong></div>
        <Link className="action-link secondary-button full-button" to="/admin/tracking">Open live locations <ArrowRight size={16} /></Link>
      </section>
      <section className="panel recent-panel">
        <div className="section-heading"><div><h2>Recent attendance</h2><p>Latest check-ins today</p></div><Link className="text-link" to="/admin/attendance">View all <ArrowRight size={15} /></Link></div>
        {today.length ? <div className="table flush-table"><table><thead><tr><th>Employee</th><th>Mode</th><th>Check-in</th><th>Status</th></tr></thead><tbody>
          {[...today].sort((a,b) => b.checkInAt-a.checkInAt).slice(0, 6).map(r => <tr key={r.uid}><td><div className="person-cell"><Avatar name={staff[r.uid]?.name} size="small" /><div><b>{staff[r.uid]?.name || "Employee"}</b><small>{displayEmployeeId(r.employeeId, r.workMode)}</small></div></div></td><td>{modeLabel(r.workMode)}</td><td>{formatTime(r.checkInAt)}</td><td><StatusBadge status={attendanceStatus(r, day, now)} /></td></tr>)}
        </tbody></table></div> : <div className="empty-state"><ClipboardList size={32} /><b>No attendance today</b><p>Employee check-ins will appear here.</p></div>}
      </section>
      <section className="panel review-panel">
        <div className="section-heading"><div><h2>Needs attention</h2><p>Pending items to review</p></div></div>
        {reviewItems.map(({ label, count, link, icon: Icon }) => <Link className="review-row" key={label} to={link}><span className={`metric-icon ${count ? "tone-amber" : "tone-neutral"}`}><Icon size={18} /></span><span>{label}</span><b>{count}</b><ArrowRight size={15} /></Link>)}
        <div className="review-footer"><Coffee size={17} /><span>{onBreak} currently on break</span></div>
      </section>
    </div>
  </>;
}
