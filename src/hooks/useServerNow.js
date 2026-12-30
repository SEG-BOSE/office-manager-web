import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { db } from "../firebase";

export default function useServerNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let offset = 0;
    const tick = () => setNow(Date.now() + offset);
    const unsub = onValue(ref(db, ".info/serverTimeOffset"), (s) => { offset = s.val() || 0; tick(); });
    const timer = setInterval(tick, 1000);
    return () => { clearInterval(timer); unsub(); };
  }, []);
  return now;
}
