import { push, ref, serverTimestamp } from "firebase/database";
import { auth, db } from "../firebase";

export const audit = (action, details) => ({
    [`auditLogs/${push(ref(db, "auditLogs")).key}`]: {
        action,
        details,
        actorUid: auth.currentUser.uid,
        actorRole: "admin",
        at: serverTimestamp(),
    },
});