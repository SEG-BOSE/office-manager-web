import { Navigate, Route, Routes } from "react-router";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import { menus } from "./layouts/menus";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./features/admin/AdminDashboard";
import EmployeeDashboard from "./features/employee/EmployeeDashboard";
import Employees from "./features/admin/Employees";
import Departments from "./features/admin/Departments";
import EditProfile from "./features/employee/Profile";
import Attendance from "./features/employee/Attendance";
import AdminAttendance from "./features/admin/AdminAttendance";
import Holidays from "./features/admin/Holidays";
import LiveMap from "./features/admin/LiveMap";
import LocationStatus from "./features/employee/LocationStatus";
import Settings from "./features/admin/Settings";
import Leave from "./features/employee/Leave";
import AdminLeave from "./features/admin/AdminLeave";
import Notifications from "./features/Notifications";
import Reports from "./features/admin/Reports";
import AuditLogs from "./features/admin/AuditLogs";
import WorkCalendar from "./features/employee/WorkCalendar";
import WeeklyHours from "./features/admin/WeeklyHours";

const screens = {
  "admin/employees": Employees,
  "admin/departments": Departments,
  "employee/profile": EditProfile,
  "employee/attendance": Attendance,
  "employee/calendar": WorkCalendar,
  "admin/weekly-hours": WeeklyHours,
  "employee/check-in": Attendance,
  "admin/attendance": AdminAttendance,
  "admin/holidays": Holidays,
  "admin/tracking": LiveMap,
  "employee/location": LocationStatus,
  "admin/settings": Settings,
  "employee/leave": Leave,
  "admin/leave": AdminLeave,
  "admin/notifications": Notifications,
  "employee/notifications": Notifications,
  "admin/reports": Reports,
   "admin/audit": AuditLogs,
};

function portal(role, Home) {
  return (
    <Route path={`/${role}`} element={<ProtectedRoute role={role}><DashboardLayout /></ProtectedRoute>}>
      <Route index element={<Home />} />
      {menus[role].slice(1).map(({ path, label, phase }) => {
        const Screen = screens[`${role}/${path}`];
        return (
          <Route key={path} path={path}
            element={Screen ? <Screen /> : <><h1>{label}</h1><p>Coming in Phase {phase}.</p></>} />
        );
      })}
    </Route>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      {portal("admin", AdminDashboard)}
      {portal("employee", EmployeeDashboard)}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}