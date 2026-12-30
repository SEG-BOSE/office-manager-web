import { useEffect, useRef, useState } from "react";
import Chart from "chart.js/auto";
import useValue from "../../hooks/useValue";
import useServerNow from "../../hooks/useServerNow";
import { dateKey, dayStartOf, duration, formatTime, lateMinutes, earlyMinutes, grossDuration, breakDuration, breakDescription, displayEmployeeId, attendanceStatus, formatHours, grossMs, breakMs, netMs } from "../../utils/time";
import { distance, OFFICE } from "../../utils/geo";

const TYPES = ["Attendance", "Late arrivals", "Onsite", "Work from home", "Missing checkout",
  "Geofence exceptions", "Leave", "Employee summary", "Department summary"];

const list = (obj) => Object.entries(obj).map(([id, v]) => ({ id, ...v }));

function ChartBox({ title, labels, datasets }) {
  const canvas = useRef(null);
  const data = JSON.stringify({ labels, datasets }); // redraw only when data changes

  useEffect(() => {
    const chart = new Chart(canvas.current, {
      type: "bar",
      data: JSON.parse(data),
      options: {
        maintainAspectRatio: false,
        scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } },
      },
    });
    return () => chart.destroy();
  }, [data]);

  return (
    <div className="stat">
      <p>{title}</p>
      <div style={{ position: "relative", height: 240 }}><canvas ref={canvas} /></div>
    </div>
  );
}

function downloadCsv(rows, name) {
  const cell = (v) => {
    let text = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text; // stops Excel running it as a formula
    return `"${text.replace(/"/g, '""')}"`;
  };
  const headers = Object.keys(rows[0]);
  const csv = [headers, ...rows.map((r) => headers.map((h) => r[h]))]
    .map((line) => line.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const now = useServerNow();
  const attendance = useValue("attendance");
  const staff = useValue("staff");
  const holidays = useValue("holidays");
  const leaves = useValue("leaveRequests");
  const exceptions = useValue("geofenceExceptions");
  const office = useValue("settings/office");

  const today = dateKey(dayStartOf(now));
  const [type, setType] = useState("Attendance");
  const [from, setFrom] = useState(today.slice(0, 8) + "01");
  const [to, setTo] = useState(today);
  const [employee, setEmployee] = useState("");
  const [department, setDepartment] = useState("");
  const [mode, setMode] = useState("");
  const [status, setStatus] = useState("");

  if (!attendance || !staff || !holidays || !leaves || !exceptions || !office) return <p>Loading...</p>;
  const radius = office.radius || 100;

  function setPeriod(period) {
    const start = new Date(today + "T00:00:00Z");
    if (period === "week") start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    if (period === "month") start.setUTCDate(1);
    setFrom(start.toISOString().slice(0, 10));
    setTo(today);
  }

  const wanted = (uid) => (!employee || uid === employee) &&
    (!department || staff[uid]?.departmentId === department);
  const who = (uid) => ({
    ID: staff[uid]?.employeeId || "",
    Name: staff[uid]?.name || "Unknown",
    Department: staff[uid]?.departmentId || "",
  });

  const records = list(attendance)
    .filter((r) => dateKey(r.dayStart) >= from && dateKey(r.dayStart) <= to &&
      wanted(r.uid) && (!mode || r.workMode === mode))
    .sort((a, b) => b.dayStart - a.dayStart);

  const state = (r) => attendanceStatus(r, dayStartOf(now), now);
  const outside = (r) => r.workMode === "onsite" && r.checkInLocation && distance(OFFICE, r.checkInLocation) > radius;

  const attendanceRow = (r) => ({
    Date: dateKey(r.dayStart), ...who(r.uid), "Mode ID": displayEmployeeId(r.employeeId, r.workMode), Mode: r.workMode,
    "Check in": formatTime(r.checkInAt), "Check out": formatTime(r.checkOutAt),
    "Late (min)": lateMinutes(r, holidays), "Early out (min)": earlyMinutes(r, holidays),
    Lunch: breakDescription(r, "lunch"), Snacks: breakDescription(r, "snacks"), Gross: grossDuration(r, now), Breaks: breakDuration(r, now), "Net worked": duration(r, now), Status: state(r),
  });

  function summary(keyOf, labelOf) {
    const groups = {};
    Object.entries(staff)
      .filter(([uid, s]) => s.approved && wanted(uid))
      .forEach(([uid]) => {
        groups[keyOf(uid)] ||= { ...labelOf(uid), "Days present": 0, "Late days": 0, "Late (min)": 0, "Missing checkout": 0, grossMs: 0, breakMs: 0, netMs: 0 };
      });
    records.forEach((r) => {
      const g = groups[keyOf(r.uid)];
      if (!g) return;
      const late = lateMinutes(r, holidays);
      g["Days present"] += 1;
      g["Late days"] += late > 0 ? 1 : 0;
      g["Late (min)"] += late;
      g["Missing checkout"] += state(r) === "Missing checkout" ? 1 : 0;
      g.grossMs += grossMs(r, now); g.breakMs += breakMs(r, now); g.netMs += netMs(r, now);
    });
    return Object.values(groups).map(({ grossMs, breakMs, netMs, ...g }) => ({ ...g, Gross: formatHours(grossMs), Breaks: formatHours(breakMs), "Net worked": formatHours(netMs) }));
  }

  function build() {
    if (type === "Leave") {
      return list(leaves)
        .filter((l) => l.startDate <= to && l.endDate >= from && wanted(l.uid))
        .map((l) => ({
          ...who(l.uid), Type: l.type, From: l.startDate, To: l.endDate,
          "Calendar days": l.type === "Half day" ? 0.5
            : (Date.parse(l.endDate) - Date.parse(l.startDate)) / 86400000 + 1,
          Reason: l.reason, Status: l.status,
        }));
    }
    if (type === "Employee summary") return summary((uid) => uid, who);
    if (type === "Department summary") {
      const dept = (uid) => staff[uid]?.departmentId || "None";
      return summary(dept, (uid) => ({ Department: dept(uid) }));
    }
    if (type === "Geofence exceptions") {
      return records.filter(outside).map((r) => ({
        Date: dateKey(r.dayStart), ...who(r.uid), "Check in": formatTime(r.checkInAt),
        "Distance (m)": distance(OFFICE, r.checkInLocation),
        Reason: exceptions[r.id]?.reason || "", Status: exceptions[r.id]?.status || "unverified",
      }));
    }
    const tests = {
      "Late arrivals": (r) => lateMinutes(r, holidays) > 0,
      "Onsite": (r) => r.workMode === "onsite",
      "Work from home": (r) => r.workMode === "wfh",
      "Missing checkout": (r) => state(r) === "Missing checkout",
    };
    return records.filter(tests[type] || (() => true)).map(attendanceRow);
  }

  const all = build();
  const statuses = [...new Set(all.map((r) => r.Status).filter(Boolean))];
  const rows = all.filter((r) => !status || r.Status === status);

  // Charts: by day, or by month for ranges over two months
  const byMonth = Date.parse(to) - Date.parse(from) > 62 * 86400000;
  const keyOf = (r) => dateKey(r.dayStart).slice(0, byMonth ? 7 : 10);
  const labels = [...new Set(records.map(keyOf))].sort();
  const count = (test) => labels.map((k) => records.filter((r) => keyOf(r) === k && test(r)).length);

  const departments = {};
  Object.values(staff).filter((s) => s.approved).forEach((s) => {
    const d = s.departmentId || "None";
    departments[d] = (departments[d] || 0) + 1;
  });
  const allDepartments = [...new Set(Object.values(staff).map((s) => s.departmentId).filter(Boolean))];

  const pick = (value, set, label, options) => (
    <select value={value} onChange={(e) => { set(e.target.value); if (set !== setStatus) setStatus(""); }}>
      <option value="">{label}</option>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );
  const row = { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 };

  return (
    <>
      <h1>Reports and Analytics</h1>
      <div style={row}>
        <button onClick={() => setPeriod("day")}>Today</button>
        <button onClick={() => setPeriod("week")}>This week</button>
        <button onClick={() => setPeriod("month")}>This month</button>
        <label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <div style={row}>
        <select value={type} onChange={(e) => { setType(e.target.value); setStatus(""); }}>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        {pick(employee, setEmployee, "All employees", Object.entries(staff).map(([uid, s]) => [uid, s.name]))}
        {pick(department, setDepartment, "All departments", allDepartments.map((d) => [d, d]))}
        {type !== "Leave" && pick(mode, setMode, "All work modes", [["onsite", "Onsite"], ["wfh", "Work from home"]])}
        {statuses.length > 0 && pick(status, setStatus, "All statuses", statuses.map((s) => [s, s]))}
        <button disabled={!rows.length}
          onClick={() => downloadCsv(rows, `${type.replace(/ /g, "-")}_${from}_to_${to}.csv`)}>
          Export CSV
        </button>
      </div>
      {from > to && <p role="alert">The From date is after the To date.</p>}

      <div className="table">
        {rows.length ? (
          <table>
            <thead><tr>{Object.keys(rows[0]).map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>{Object.values(r).map((v, j) => <td key={j}>{v}</td>)}</tr>
              ))}
            </tbody>
          </table>
        ) : <p>No records for these filters.</p>}
      </div>

      <h2>Charts</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))", gap: 16 }}>
        <ChartBox title={`Attendance by ${byMonth ? "month" : "day"}`} labels={labels} datasets={[
          { label: "Onsite", data: count((r) => r.workMode === "onsite"), backgroundColor: "#16a34a" },
          { label: "Work from home", data: count((r) => r.workMode === "wfh"), backgroundColor: "#2563eb" },
        ]} />
        <ChartBox title="Late arrivals" labels={labels} datasets={[
          { label: "Late", data: count((r) => lateMinutes(r, holidays) > 0), backgroundColor: "#dc2626" },
        ]} />
        <ChartBox title="Approved employees by department" labels={Object.keys(departments)} datasets={[
          { label: "Employees", data: Object.values(departments), backgroundColor: "#2563eb" },
        ]} />
      </div>
    </>
  );
}
