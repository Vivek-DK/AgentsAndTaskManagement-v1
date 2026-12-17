import { useEffect, useState } from "react";

// True once something has been loading for a while, so we can explain the wait.
export const useSlow = (loading: boolean, delay = 4000) => {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setSlow(true), delay);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [loading, delay]);

  return slow;
};
