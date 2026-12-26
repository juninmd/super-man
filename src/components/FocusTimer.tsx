import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Target, Timer } from 'lucide-react';
import {
  FOCUS_DURATION_MS,
  completeFocusSession,
  focusTabTitle,
  formatClock,
  loadFocusState,
  pauseFocusSession,
  remainingMs,
  resetFocusSession,
  resumeFocusSession,
  startFocusSession,
} from '../lib/focus';
import { useTabTitle } from '../hooks/useTabTitle';
import type { FocusState, StorageLike } from '../lib/focus';

interface FocusTimerProps {
  addToast?: (msg: string, type?: 'info' | 'success' | 'warning') => void;
}

const memoryStore = new Map<string, string>();
const memoryStorage: StorageLike = {
  getItem: (key) => memoryStore.get(key) ?? null,
  setItem: (key, value) => {
    memoryStore.set(key, value);
  },
  removeItem: (key) => {
    memoryStore.delete(key);
  },
};

const getStorage = (): StorageLike => {
  try {
    return window.localStorage;
  } catch {
    return memoryStorage;
  }
};

const readInitialState = (): FocusState => {
  try {
    return loadFocusState(getStorage());
  } catch {
    return { session: null, sessionsToday: 0 };
  }
};

const FocusTimer = ({ addToast }: FocusTimerProps) => {
  const [state, setState] = useState<FocusState>(readInitialState);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [finishedAway, setFinishedAway] = useState(false);
  const session = state.session;

  useTabTitle(focusTabTitle(session, new Date(nowMs), finishedAway));

  useEffect(() => {
    if (!session || session.endsAt === null) return;
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (session.endsAt !== null && current >= session.endsAt) {
        const sessionsToday = completeFocusSession(getStorage(), new Date(current));
        setState({ session: null, sessionsToday });
        setFinishedAway(document.hidden);
        addToast?.('Focus session complete. The work is done.', 'success');
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [session, addToast]);

  // The tab keeps saying "complete" until someone comes back to read it.
  useEffect(() => {
    if (!finishedAway) return;
    const clear = () => { if (!document.hidden) setFinishedAway(false); };
    document.addEventListener('visibilitychange', clear);
    return () => document.removeEventListener('visibilitychange', clear);
  }, [finishedAway]);

  const handleStart = () => {
    const now = new Date();
    const next = startFocusSession(getStorage(), now);
    setNowMs(now.getTime());
    setState((prev) => ({ ...prev, session: next }));
  };

  const handlePause = () => {
    if (!session) return;
    const now = new Date();
    const paused = pauseFocusSession(getStorage(), session, now);
    setNowMs(now.getTime());
    setState((prev) => ({ ...prev, session: paused }));
  };

  const handleResume = () => {
    if (!session) return;
    const now = new Date();
    const resumed = resumeFocusSession(getStorage(), session, now);
    setNowMs(now.getTime());
    setState((prev) => ({ ...prev, session: resumed }));
  };

  const handleReset = () => {
    resetFocusSession(getStorage());
    setState((prev) => ({ ...prev, session: null }));
  };

  const duration = session?.durationMs ?? FOCUS_DURATION_MS;
  const remaining = session ? remainingMs(session, new Date(nowMs)) : FOCUS_DURATION_MS;
  const progress = duration > 0 ? Math.round(((duration - remaining) / duration) * 100) : 0;
  const isRunning = session !== null && session.endsAt !== null;
  const isPaused = session !== null && session.endsAt === null;
  const statusLabel = isRunning ? 'Session running' : isPaused ? 'Paused' : 'Ready to focus';

  return (
    <section id="focus" className="max-w-4xl mx-auto my-20 px-6 scroll-mt-6">
      <div className="bg-surface-100/60 backdrop-blur-md rounded-2xl border border-white/5 shadow-2xl p-6 md:p-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="flex items-start gap-4">
            <Timer className="text-primary shrink-0 mt-1" size={28} />
            <div>
              <h2 className="text-2xl md:text-3xl font-bold uppercase tracking-tight text-white font-heading">
                Deep Work
              </h2>
              <p className="text-text-secondary mt-2">
                Silence distractions. One focused session of 25 minutes, no excuses.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary border border-primary/20 rounded-lg font-bold self-start md:self-auto">
            <Target size={18} />
            {state.sessionsToday} {state.sessionsToday === 1 ? 'session' : 'sessions'} today
          </div>
        </div>

        <div className="bg-black/30 border border-white/5 rounded-2xl p-8 flex flex-col items-center text-center mb-8">
          <span className="text-xs uppercase tracking-[0.2em] text-text-secondary mb-3">{statusLabel}</span>
          <div
            role="timer"
            aria-label="Focus timer remaining"
            className="text-6xl md:text-7xl font-mono font-bold text-white tabular-nums tracking-tighter mb-6"
          >
            {formatClock(remaining)}
          </div>
          <div
            role="progressbar"
            aria-label="Session progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="w-full max-w-md h-3 bg-surface-200 rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-gradient-to-r from-primary to-orange-400 shadow-[0_0_20px_rgba(245,158,11,0.5)] transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4">
          {!session && (
            <button
              type="button"
              onClick={handleStart}
              className="flex items-center justify-center gap-2 px-8 py-3 bg-primary text-black rounded-lg font-bold uppercase tracking-wide hover:brightness-110 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Play size={18} /> Start Focus
            </button>
          )}
          {isRunning && (
            <button
              type="button"
              onClick={handlePause}
              className="flex items-center justify-center gap-2 px-8 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-bold uppercase tracking-wide transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Pause size={18} /> Pause
            </button>
          )}
          {isPaused && (
            <button
              type="button"
              onClick={handleResume}
              className="flex items-center justify-center gap-2 px-8 py-3 bg-primary text-black rounded-lg font-bold uppercase tracking-wide hover:brightness-110 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Play size={18} /> Resume
            </button>
          )}
          {session && (
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center justify-center gap-2 px-8 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg font-medium transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <RotateCcw size={18} /> Reset
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default FocusTimer;
