import {
    LayoutDashboard,
    MapPin,
    Users,
    CalendarCheck,
    Plane,
    Building2,
    CalendarDays,
    ChartColumn,
    Bell,
    ScrollText,
    Settings,
    User,
    Clock,
} from "lucide-react";

const item = (path, label, icon, phase) => ({ path, label, icon, phase });

export const menus = {
    admin: [
        item("", "Dashboard", LayoutDashboard),
        item("tracking", "Live Employee Tracking", MapPin, 6),
        item("employees", "Employee Management", Users, 4),
        item("attendance", "Attendance Management", CalendarCheck, 5),
        item("weekly-hours", "Weekly Hours", Clock),
        item("leave", "Leave Management", Plane, 7),
        item("departments", "Departments", Building2, 4),
        item("holidays", "Holidays", CalendarDays, 5),
        item("reports", "Reports and Analytics", ChartColumn, 9),
        item("notifications", "Notifications", Bell, 8),
        item("audit", "Audit Logs", ScrollText, 10),
        item("settings", "Settings", Settings, 6),
    ],
    employee: [
        item("", "Dashboard", LayoutDashboard),
        item("profile", "My Profile", User, 4),
        item("attendance", "My Attendance", CalendarCheck, 5),
        item("calendar", "Work Calendar", CalendarDays),
        item("check-in", "Check In / Check Out", Clock, 5),
        item("location", "Live Location Status", MapPin, 6),
        item("leave", "Leave Management", Plane, 7),
        item("notifications", "Notifications", Bell, 8),
    ],
};