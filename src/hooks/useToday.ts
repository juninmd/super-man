import { useEffect, useState } from 'react';
import { localDateKey, msUntilNextDay } from '../lib/day';

/** Current local day (`YYYY-MM-DD`); re-renders when it changes, even if the page stays open overnight. */
export const useToday = () => {
  const [today, setToday] = useState(() => localDateKey());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => {
      clearTimeout(timer);
      setToday(localDateKey());
      timer = setTimeout(sync, msUntilNextDay());
    };
    sync();

    // Timers stop while a laptop or phone sleeps, so check again when the page comes back.
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  return today;
};
