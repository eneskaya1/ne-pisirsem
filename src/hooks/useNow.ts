import { useEffect, useState } from 'react';

/** The current time, refreshed every `everyMs` (or frozen when null), for countdowns. */
export function useNow(everyMs: number | null = 30000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (everyMs === null) return;
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
