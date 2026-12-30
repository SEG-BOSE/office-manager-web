import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { get, ref } from "firebase/database";
import { auth, db } from "../firebase";
import { registration } from "../services/authService";

const AuthContext = createContext(null);
// Context hook is intentionally colocated with its provider.
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

function blockedReason(staff) {
  if (!staff) return "No staff record was found for this account.";
  if (staff.status === "rejected") return "Your registration was rejected.";
  if (staff.status === "disabled") return "Your account is disabled.";
  if (staff.approved !== true) return "Your account is waiting for admin approval.";
  if (staff.role !== "employee") return "Access denied.";
  return "";
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, role: null, profile: null });
  const [notice, setNotice] = useState("");

  useEffect(() => onAuthStateChanged(auth, async (user) => {
    const signedOut = { loading: false, user: null, role: null, profile: null };
    if (!user || registration.inProgress) return setState(signedOut);

    setState({ ...signedOut, loading: true });
    try {
      const token = await user.getIdTokenResult();
      if (token.claims.admin === true) {
        return setState({ loading: false, user, role: "admin", profile: null });
      }
      const staff = (await get(ref(db, `staff/${user.uid}`))).val();
      const reason = blockedReason(staff);
      if (reason) {
        setNotice(reason);
        return signOut(auth);
      }
      setState({ loading: false, user, role: "employee", profile: staff });
    } catch {
      setNotice("Could not check your account. Please try again.");
      await signOut(auth);
    }
  }), []);

  return (
    <AuthContext.Provider value={{ ...state, notice, setNotice }}>
      {children}
    </AuthContext.Provider>
  );
}