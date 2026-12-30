import { Building2, CalendarCheck, Clock, ShieldCheck } from "lucide-react";
export default function AuthFrame({ children }) {
  return <div className="auth-wrap">
    <aside className="auth-aside"><div className="auth-brand"><span className="brand-icon"><Building2 size={24} /></span>OfficeManager</div>
      <div><h2>One workspace. A more organized workday.</h2><p>Manage attendance, leave, records and your team in one place.</p></div>
      <div><div className="auth-feature"><Clock size={21} /> Shift and break management</div><div className="auth-feature"><CalendarCheck size={21} /> Employee work calendar</div><div className="auth-feature"><ShieldCheck size={21} /> Consent-based location sharing</div></div>
    </aside>
    <main className="auth-main">{children}</main>
  </div>;
}
