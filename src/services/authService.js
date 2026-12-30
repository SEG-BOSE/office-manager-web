import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    signOut,
    deleteUser,
} from "firebase/auth";
import { ref, update, serverTimestamp } from "firebase/database";
import { auth, db } from "../firebase";

// Stops the login check from running before the record is saved
export const registration = { inProgress: false };

export async function registerEmployee({ password, ...form }) {
    registration.inProgress = true;
    try {
        const { user } = await createUserWithEmailAndPassword(auth, form.email.trim(), password);
        try {
            await update(ref(db), {
                [`staff/${user.uid}`]: {
                    name: form.name.trim(),
                    email: user.email,
                    phone: form.phone.trim(),
                    departmentId: form.departmentId.trim(),
                    designation: form.designation.trim(),
                    role: "employee",
                    approved: false,
                    status: "pending",
                },
                [`registrationRequests/${user.uid}`]: {
                    status: "pending",
                    submittedAt: serverTimestamp(),
                },
            });
        } catch (error) {
            await deleteUser(user); // so the same email can try again
            throw error;
        }
        await signOut(auth);
    } finally {
        registration.inProgress = false;
    }
}

export const login = (email, password) => signInWithEmailAndPassword(auth, email.trim(), password);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim());
export const logout = () => signOut(auth);

export function errorMessage(error) {
    const messages = {
        "auth/invalid-credential": "Invalid email or password.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/email-already-in-use": "This email is already registered.",
        "auth/weak-password": "Use at least 6 characters for the password.",
        "auth/too-many-requests": "Too many attempts. Try again later.",
        "auth/network-request-failed": "Network error. Check your connection.",
        "auth/user-disabled": "Your account is disabled.",

    };
    console.error(error);
    return messages[error.code] || `Error: ${error.code || error.message}`;
}