import { get, push, ref, runTransaction, serverTimestamp, update } from "firebase/database";
import { auth, db } from "../firebase";

const actions = {
    approve: { approved: true, status: "active" },
    reject: { approved: false, status: "rejected" },
    disable: { approved: true, status: "disabled" },
    reactivate: { approved: true, status: "active" },
};

export async function manageEmployee(uid, action) {
    const staff = (await get(ref(db, `staff/${uid}`))).val();
    if (!staff) throw new Error("Employee not found.");

    const { approved, status } = actions[action];
    const updates = {
            [`staff/${uid}/approved`]: approved,
            [`staff/${uid}/status`]: status,
            [`auditLogs/${push(ref(db, "auditLogs")).key}`]: {
                action,
                actorUid: auth.currentUser.uid,
                actorRole: "admin",
                targetUid: uid,
                at: serverTimestamp(),
            },
            [`notifications/${uid}/${push(ref(db, `notifications/${uid}`)).key}`]: {
      title: "Account update", message: `Your account is now ${status}.`,
      createdAt: serverTimestamp(), read: false, relatedId: uid,
    },
  };

  if (action === "approve" && !staff.employeeId) {
    const result = await runTransaction(ref(db, "employeeIdCounter"), (n) => (n || 0) + 1);
    updates[`staff/${uid}/employeeId`] = `EMP-${String(result.snapshot.val()).padStart(4, "0")}`;
  }
  if (action === "approve" || action === "reject") {
    updates[`registrationRequests/${uid}/status`] = action === "approve" ? "approved" : "rejected";
  }
  await update(ref(db), updates);
}