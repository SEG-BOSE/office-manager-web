import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { db } from "../firebase";

export function useValueResult(path) {
  const [result, setResult] = useState({ path: "", value: null, error: "" });
  useEffect(() => onValue(ref(db, path),
    (s) => setResult({ path, value: s.val() ?? {}, error: "" }),
    () => setResult({ path, value: null, error: `Could not read ${path}. Check Firebase permissions.` })), [path]);
  return result.path === path ? result : { value: null, error: "" };
}
export default function useValue(path) {
  return useValueResult(path).value;
}
