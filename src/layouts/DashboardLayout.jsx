import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { Building2, ChevronRight, LogOut, Menu, Search, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { logout } from "../services/authService";
import Tracker from "../features/employee/Tracker";
import { menus } from "./menus";
import { Bell } from "../features/Notifications";
import Avatar from "../components/Avatar";

const groups = {
  admin: [
    ["Workspace", ["", "tracking", "employees"]],
    ["Time & attendance", ["attendance", "weekly-hours", "leave", "holidays"]],
    ["Organization", ["departments", "reports", "notifications"]],
    ["System", ["audit", "settings"]],
  ],
  employee: [
    ["Workspace", ["", "profile"]],
    ["Time & attendance", ["check-in", "attendance", "calendar", "location", "leave"]],
    ["Updates", ["notifications"]],
  ],
};
const shortLabel = { tracking: "Live locations", employees: "Employees", reports: "Reports & analytics", attendance: "Attendance", leave: "Leave management" };
export default function DashboardLayout() {
  const { role, profile, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const location = useLocation();
  const name = profile?.name || user.email;
  const route = location.pathname.split("/").filter(Boolean)[1] || "";
  const active = menus[role].find(({ path }) => path === route);
  const results = menus[role].filter((m) => m.label.toLowerCase().includes(query.trim().toLowerCase()) || (shortLabel[m.path] || "").toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); searchRef.current?.focus();
      }
      if (e.key === "Escape") { setOpen(false); setSearchOpen(false); searchRef.current?.blur(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const navUrl = (path) => `/${role}${path ? "/" + path : ""}`;
  function closeSearch() { setSearchOpen(false); setQuery(""); }
  return (
    <div className="shell">
      {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <NavLink to={navUrl("")} end className="brand" onClick={() => setOpen(false)}>
          <span className="brand-icon"><Building2 size={23} strokeWidth={2.1} /></span>
          <span><b>Office<span>Manager</span></b><small>{role === "admin" ? "Admin workspace" : "Employee workspace"}</small></span>
        </NavLink>
        <nav aria-label="Main navigation" className="sidebar-nav">
          {groups[role].map(([title, paths]) => <div className="nav-group" key={title}>
            <p>{title}</p>
            {paths.map((path) => {
              const { label, icon: Icon } = menus[role].find((m) => m.path === path);
              return <NavLink key={label} to={navUrl(path)} end onClick={() => setOpen(false)}>
                <Icon size={18} strokeWidth={1.8} /><span>{shortLabel[path] || label}</span>
              </NavLink>;
            })}
          </div>)}
        </nav>
        <div className="sidebar-account">
          <div className="account-line"><Avatar name={name} /><div><b>{name}</b><small>{role === "admin" ? "Administrator" : "Employee"}</small></div></div>
          <button className="logout" onClick={logout}><LogOut size={17} /> Sign out</button>
        </div>
      </aside>
      <div className="content">
        <header className="topbar">
          <button className="menu icon-button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={21} /> : <Menu size={21} />}</button>
          <div className="breadcrumb"><span>{role === "admin" ? "Administration" : "My workspace"}</span><ChevronRight size={14} /><b>{active?.label || "Dashboard"}</b></div>
          <div className="global-search" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setSearchOpen(false); }}>
            <div className="search-input"><Search size={18} /><input ref={searchRef} aria-label="Find a page" placeholder="Find a page..." value={query} onFocus={() => setSearchOpen(true)} onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }} /><kbd>Ctrl K</kbd></div>
            {searchOpen && <div className="search-results">{results.length ? results.map(({ path, label, icon: Icon }) => <NavLink key={path} to={navUrl(path)} onClick={closeSearch}><Icon size={17} />{label}<ChevronRight size={14} /></NavLink>) : <p>No matching pages.</p>}</div>}
          </div>
          <div className="header-actions"><Bell /><span className="header-avatar"><Avatar name={name} size="small" /></span></div>
        </header>
        <main className="page">
          {role === "employee" && <Tracker />}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
