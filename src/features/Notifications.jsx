import { Link } from "react-router";
import { ref, update } from "firebase/database";
import { Bell as BellIcon } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import useValue from "../hooks/useValue";
import useServerNow from "../hooks/useServerNow";
import { dayStartOf, formatDate, formatTime, lateMinutes } from "../utils/time";

const list = (object) => Object.entries(object || {});

// Admin alerts are built from live data, so employees never write notifications
function AdminFeed({ render }) {
  const { user } = useAuth();
  const staff = useValue("staff") || {};
  const signups = useValue("registrationRequests");
  const leaves = useValue("leaveRequests");
  const exceptions = useValue("geofenceExceptions");
  const records = useValue("attendance");
  const holidays = useValue("holidays") || {};
  const reads = useValue(`notificationReads/${user.uid}`) || {};
  const now = useServerNow();

  const items = [];
  const add = (id, title, uid, text, at) =>
    items.push({ id, title, message: `${staff[uid]?.name || "Employee"} ${text}`, at, read: Boolean(reads[id]) });
  const today = dayStartOf(now);

  list(signups).forEach(([uid, r]) => r.status === "pending" &&
    add(`reg_${uid}`, "New registration", uid, "is waiting for approval.", r.submittedAt));
  list(leaves).forEach(([id, r]) => r.status === "pending" &&
    add(`leave_${id}`, "Leave request", r.uid, `asked for leave from ${r.startDate}.`, r.createdAt));
  list(exceptions).forEach(([id, r]) => r.status === "pending" &&
    add(`exc_${id}`, "Geofence exception", r.uid, "asked for an exception.", r.createdAt));
  list(records).forEach(([id, r]) => {
    if (r.dayStart === today) {
      const late = lateMinutes(r, holidays);
      if (late) add(`late_${id}`, "Late check-in", r.uid, `was ${late} minutes late.`, r.checkInAt);
      if (r.checkOutAt) add(`out_${id}`, "Check-out", r.uid, "checked out.", r.checkOutAt);
    } else if (r.dayStart < today && !r.checkOutAt) {
      add(`miss_${id}`, "Missing checkout", r.uid, "did not check out.", r.checkInAt);
    }
  });

  const markRead = (ids) => update(ref(db, `notificationReads/${user.uid}`),
    Object.fromEntries(ids.map((id) => [id, true])));
  return render(items.sort((a, b) => b.at - a.at), markRead);
}

function EmployeeFeed({ render }) {
  const { user } = useAuth();
  const data = useValue(`notifications/${user.uid}`);
  const items = list(data).map(([id, n]) => ({ id, ...n, at: n.createdAt }))
    .sort((a, b) => b.at - a.at);
  const markRead = (ids) => update(ref(db, `notifications/${user.uid}`),
    Object.fromEntries(ids.map((id) => [`${id}/read`, true])));
  return render(items, markRead);
}

function Feed({ render }) {
  const { role } = useAuth();
  return role === "admin" ? <AdminFeed render={render} /> : <EmployeeFeed render={render} />;
}

export function Bell() {
  const { role } = useAuth();
  return <Feed render={(items) => {
    const unread = items.filter((n) => !n.read).length;
    return (
      <Link className="notification-button" to={`/${role}/notifications`} aria-label={`${unread} unread notifications`}>
        <BellIcon size={20} /> {unread > 0 && <b>{unread}</b>}
      </Link>
    );
  }} />;
}

export default function Notifications() {
  return <Feed render={(items, markRead) => {
    const unread = items.filter((n) => !n.read).map((n) => n.id);
    return (
      <>
        <h1>Notifications</h1>
        {unread.length > 0 && <button onClick={() => markRead(unread)}>Mark all as read</button>}
        {!items.length && <p>No notifications yet.</p>}
        {items.map((n) => (
          <div className="stat" key={n.id} style={{ marginTop: 12, borderLeft: n.read ? undefined : "4px solid #2563eb" }}>
            <b>{n.title}</b>
            <p>{n.message}</p>
            <small>{formatDate(n.at)} {formatTime(n.at)}</small>{" "}
            {!n.read && <button onClick={() => markRead([n.id])}>Mark as read</button>}
          </div>
        ))}
      </>
    );
  }} />;
}
