
import { useState, useEffect, useRef } from 'react';
import { Flame, RefreshCcw, Bell, Check } from 'lucide-react';
import { HABITS, REMINDERS } from '../constants/tracker';
import { useToday } from '../hooks/useToday';
import { localDateKey } from '../lib/day';

interface TrackerProps {
  addToast: (msg: string, type?: 'info' | 'success' | 'warning') => void;
}

const Tracker = ({ addToast }: TrackerProps) => {
  const [checkedState, setCheckedState] = useState<boolean[]>(
    new Array(HABITS.length).fill(false)
  );
  const [streak, setStreak] = useState(0);
  const confettiTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const todayKey = useToday();
  const shownDayRef = useRef(todayKey);

  // Load the day from local storage: on start and again when midnight passes with the page open
  useEffect(() => {
    if (shownDayRef.current !== todayKey) {
      shownDayRef.current = todayKey;
      addToast("New day. The protocol starts over.", "info");
    }
    const storedDate = localStorage.getItem('habitDate2026');
    let storedState: boolean[] = [];
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem('habitState2026') || '[]');
      if (Array.isArray(parsed)) storedState = parsed.map(Boolean);
    } catch {
      // Corrupted value: fall back to an empty day instead of crashing the app.
    }
    const parsedStreak = parseInt(localStorage.getItem('habitStreak2026') || '0', 10);
    // A streak is consecutive days: last credit before yesterday means a day was missed.
    // No credit date at all (saved before it was tracked) is kept as is.
    const streakDate = localStorage.getItem('habitStreakDate2026');
    const now = new Date();
    const yesterdayKey = localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const streakBroken = streakDate !== null && streakDate !== todayKey && streakDate !== yesterdayKey;
    const storedStreak = !streakBroken && Number.isFinite(parsedStreak) && parsedStreak > 0 ? parsedStreak : 0;
    if (streakBroken) localStorage.setItem('habitStreak2026', '0');

    if (storedDate !== todayKey) {
      // New day logic
      localStorage.setItem('habitDate2026', todayKey);
      localStorage.setItem('habitState2026', JSON.stringify([])); // clear for new day
      setCheckedState(new Array(HABITS.length).fill(false));
    } else {
      // Same day, load state
      if (storedState.length === HABITS.length) {
        setCheckedState(storedState);
      } else {
        if (storedState.length < HABITS.length) {
          const newArr = [...storedState, ...new Array(HABITS.length - storedState.length).fill(false)];
          setCheckedState(newArr);
        } else {
          setCheckedState(new Array(HABITS.length).fill(false));
        }
      }
    }
    setStreak(storedStreak);
  }, [todayKey, addToast]);

  useEffect(() => {
    return () => {
      if (confettiTimerRef.current !== null) {
        clearInterval(confettiTimerRef.current);
        confettiTimerRef.current = null;
      }
    };
  }, []);

  const stopConfetti = () => {
    if (confettiTimerRef.current !== null) {
      clearInterval(confettiTimerRef.current);
      confettiTimerRef.current = null;
    }
  };

  const handleOnChange = (position: number) => {
    const updatedCheckedState = checkedState.map((item, index) =>
      index === position ? !item : item
    );

    setCheckedState(updatedCheckedState);
    localStorage.setItem('habitState2026', JSON.stringify(updatedCheckedState));

    // Check for 100% completion
    const allCompleted = updatedCheckedState.every(Boolean);
    if (allCompleted && !checkedState.every(Boolean)) {
      fireConfetti();
      addToast("Protocol Complete. You won the day.", "success");
      // Untick + retick must not farm the streak: credit at most once per day.
      if (localStorage.getItem('habitStreakDate2026') !== todayKey) {
        const newStreak = streak + 1;
        setStreak(newStreak);
        localStorage.setItem('habitStreak2026', newStreak.toString());
        localStorage.setItem('habitStreakDate2026', todayKey);
      }
    }
  };

  const fireConfetti = async () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Loaded only on the day it is earned: most visits never see it.
    const confetti = await import('canvas-confetti').then((module) => module.default, () => null);
    if (!confetti) return;

    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    stopConfetti();
    const interval = setInterval(function () {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        stopConfetti();
        return;
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
    confettiTimerRef.current = interval;
  };

  const resetDay = () => {
    if (confirm("Are you sure you want to reset today's progress?")) {
      stopConfetti();
      const resetState = new Array(HABITS.length).fill(false);
      setCheckedState(resetState);
      localStorage.setItem('habitState2026', JSON.stringify(resetState));
      addToast("Day reset.", "warning");
    }
  };

  const showReminder = () => {
    const randomReminder = REMINDERS[Math.floor(Math.random() * REMINDERS.length)];
    addToast(randomReminder, 'info');
  };

  const completedCount = checkedState.filter(Boolean).length;
  const progressPercentage = Math.round((completedCount / HABITS.length) * 100);
  const todayDisplay = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <section className="max-w-4xl mx-auto my-20 p-6 md:p-10 bg-surface-100/60 backdrop-blur-md rounded-2xl border border-white/5 shadow-2xl" id="tracker">
      <div className="flex flex-col md:flex-row justify-between md:items-end mb-10 gap-6">
        <div>
          <h2 className="text-3xl md:text-4xl font-bold uppercase font-heading tracking-tight mb-2">The Battlefield</h2>
          <p className="text-text-secondary">Execute the protocol. No excuses.</p>
        </div>

        <div className="flex flex-col items-start md:items-end">
          <span className="text-sm text-text-secondary mb-2 capitalize">{todayDisplay}</span>
          <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary border border-primary/20 rounded-lg font-bold">
            <Flame size={18} className={streak > 0 ? "animate-pulse" : ""} />
            {streak} Days of Focus
          </div>
        </div>
      </div>

      <div className="mb-10">
        <div className="flex justify-between mb-3 text-sm font-bold uppercase tracking-wider text-text-secondary">
          <span>Mission Status</span>
          <span className={progressPercentage === 100 ? "text-primary" : "text-white"}>{progressPercentage}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Mission Status"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercentage}
          className="h-3 bg-surface-200 rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-gradient-to-r from-primary to-orange-400 shadow-[0_0_20px_rgba(245,158,11,0.5)] transition-all duration-700 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      <div className="space-y-4">
        {HABITS.map((habit, index) => (
          <button
            type="button"
            key={index}
            role="checkbox"
            aria-checked={checkedState[index]}
            onClick={() => handleOnChange(index)}
            className={`group relative w-full text-left p-5 rounded-xl border transition-all duration-300 cursor-pointer flex items-center gap-4 overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary
                    ${checkedState[index]
                ? 'bg-green-500/10 border-green-500/30'
                : 'bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/[0.07]'
              }
                `}
          >
            <div aria-hidden="true" className={`
                    w-6 h-6 shrink-0 rounded flex items-center justify-center transition-all duration-300 transform group-hover:scale-110
                    ${checkedState[index] ? 'bg-green-500 text-black' : 'border-2 border-text-secondary'}
                `}>
              {checkedState[index] && <Check size={16} strokeWidth={4} />}
            </div>

            <span className={`
                    text-lg font-medium transition-all duration-300 select-none flex-grow
                    ${checkedState[index] ? 'text-text-secondary line-through' : 'text-white'}
                `}>
              {habit}
            </span>

            {/* Hover Effect Gradient */}
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none" />
          </button>
        ))}
      </div>

      <div className="mt-12 flex flex-col sm:flex-row justify-center gap-4">
        <button
          onClick={showReminder}
          className="flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-all"
        >
          <Bell size={18} /> Stoic Reminder
        </button>
        <button
          onClick={resetDay}
          className="flex items-center gap-2 px-6 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg font-medium transition-all"
        >
          <RefreshCcw size={18} /> Reset Day
        </button>
      </div>
    </section>
  );
};

export default Tracker;
