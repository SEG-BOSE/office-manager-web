import { Link } from "react-router";
import { ArrowRight, CalendarDays, Clock, Coffee, CalendarCheck, BriefcaseBusiness, CheckCircle2, Utensils } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import StatCard from "../../components/StatCard";
import WeekHours from "../../components/WeekHours";
import Avatar from "../../components/Avatar";
import StatusBadge from "../../components/StatusBadge";
import useEmployeeRecords from "../../hooks/useEmployeeRecords";
import useValue from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import { attendanceStatus, breakDescription, dayStartOf, displayEmployeeId, duration, formatTime, latestByDay, modeLabel, weekStats } from "../../utils/time";

export default function EmployeeDashboard() {
  const { profile, user } = useAuth();
  const { records, error } = useEmployeeRecords("attendance", user.uid);
  const { records: leaves, error: leaveError } = useEmployeeRecords("leaveRequests", user.uid);
  const holidays = useValue("holidays");
  const now = useServerNow();
  const today = dayStartOf(now);
  if (error || leaveError) return <p role="alert">{error || leaveError}</p>;
  if (!records || !holidays || !leaves) return <div className="panel loading-panel">Loading dashboard…</div>;
  const current = latestByDay(records).get(today);
  return <>
    <div className="dashboard-heading section-heading">
      <div><h1>Welcome, {profile.name}</h1><p>{profile.designation} · {profile.departmentId}</p></div>
      <div className="date-chip"><CalendarDays size={18} />{new Date(now).toLocaleDateString("en-IN", { dateStyle: "full", timeZone: "Asia/Kolkata" })}</div>
    </div>
    <section className="shift-hero">
      <div><div className="hero-profile"><Avatar name={profile.name} size="large" /><div><small>Employee ID</small><b>{displayEmployeeId(profile.employeeId, current?.workMode)}</b></div></div>
        <h2>Your workday</h2><p>9:00 AM – 5:00 PM IST · Monday to Saturday</p>
        <div className="hero-actions"><Link className="hero-button" to="/employee/check-in">Manage today’s shift <ArrowRight size={18} /></Link><Link className="hero-outline" to="/employee/calendar"><CalendarDays size={17} /> Work calendar</Link></div>
      </div>
      <div className="shift-clock"><Clock size={24} /><small>Current time (IST)</small><strong>{formatTime(now)}</strong><StatusBadge status={attendanceStatus(current, today, now)} /></div>
    </section>
    <div className="metric-grid employee-metrics">
      <StatCard label="Today's status" value={attendanceStatus(current, today, now)} icon={CheckCircle2} tone="green" />
      <StatCard label="Work mode" value={modeLabel(current?.workMode)} icon={BriefcaseBusiness} tone="purple" />
      <StatCard label="Check-in" value={formatTime(current?.checkInAt)} icon={CalendarCheck} />
      <StatCard label="Net worked today" value={duration(current, now)} icon={Clock} tone="amber" />
    </div>
    <div className="employee-dashboard-grid">
      <WeekHours stats={weekStats(records, today, now, holidays, leaves)} />
      <section className="panel break-summary"><div className="section-heading"><div><h2>Today's breaks</h2><p>Lunch and snacks</p></div></div>
        {[["lunch", "Lunch", Utensils], ["snacks", "Snacks", Coffee]].map(([type, label, Icon]) => <div className="mode-row" key={type}><span className="metric-icon tone-amber"><Icon size={19} /></span><div><b>{label}</b><small>{breakDescription(current,type) === "—" ? "Not recorded" : breakDescription(current,type)}</small></div></div>)}
        <Link className="action-link secondary-button full-button" to="/employee/check-in">Manage breaks <ArrowRight size={16} /></Link>
      </section>
    </div>
  </>;
}
