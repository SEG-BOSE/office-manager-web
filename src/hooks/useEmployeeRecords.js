import { useEffect, useState } from "react";
import { equalTo, onValue, orderByChild, query, ref } from "firebase/database";
import { db } from "../firebase";

export default function useEmployeeRecords(path, uid) {
  const [result, setResult] = useState({ path: "", uid: "", records: null, error: "" });
  useEffect(() => {
    return onValue(query(ref(db, path), orderByChild("uid"), equalTo(uid)),
      (s) => setResult({ path, uid, records: Object.entries(s.val() || {}).map(([id, r]) => ({ ...r, id })), error: "" }),
      () => setResult({ path, uid, records: null, error: `Could not load ${path}. Check Firebase permissions.` }));
  }, [path, uid]);
  return result.path === path && result.uid === uid ? result : { records: null, error: "" };
}
