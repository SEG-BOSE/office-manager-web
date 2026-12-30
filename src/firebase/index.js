import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { firebaseConfig } from "./config";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Stays null until you add the URL, so nothing is guessed
export const db = firebaseConfig.databaseURL ? getDatabase(app) : null;