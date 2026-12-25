import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { AlertTriangle, CheckCircle2, NotebookPen, Save } from 'lucide-react';
import JournalHistory from './JournalHistory';
import {
  MAX_TEXT_LENGTH,
  buildEntry,
  deleteJournalEntry,
  loadJournal,
  localDateKey,
  saveJournalEntry,
} from '../lib/journal';
import type { JournalEntry } from '../lib/journal';

const FIELDS = [
  { key: 'victory', label: 'What did I conquer today?', placeholder: 'The hard thing I did not avoid...' },
  { key: 'failure', label: 'Where did I fail?', placeholder: 'No excuses. Name the weakness...' },
  { key: 'nextAction', label: "Tomorrow's first strike", placeholder: 'The single action that matters most...' },
] as const;

type FieldKey = (typeof FIELDS)[number]['key'];

interface Draft {
  victory: string;
  failure: string;
  nextAction: string;
  score: number;
}

const emptyDraft: Draft = { victory: '', failure: '', nextAction: '', score: 3 };

const readInitial = () => {
  try {
    return loadJournal(localStorage);
  } catch {
    return { entries: [] as JournalEntry[], error: 'Browser storage is unavailable. Reviews will not be saved.' };
  }
};

const Journal = () => {
  const [today] = useState(() => new Date());
  const todayKey = localDateKey(today);
  const [loaded] = useState(readInitial);
  const [entries, setEntries] = useState<JournalEntry[]>(loaded.entries);
  const todayEntry = loaded.entries.find((entry) => entry.date === todayKey);
  const [draft, setDraft] = useState<Draft>(() =>
    todayEntry
      ? {
          victory: todayEntry.victory,
          failure: todayEntry.failure,
          nextAction: todayEntry.nextAction,
          score: todayEntry.score,
        }
      : emptyDraft,
  );
  const [status, setStatus] = useState<{ tone: 'info' | 'success' | 'error'; message: string } | null>(
    loaded.error ? { tone: 'error', message: loaded.error } : null,
  );

  const updateText = (key: FieldKey, event: ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.currentTarget.value;
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    const result = buildEntry({ date: todayKey, ...draft });
    if (!result.ok) {
      setStatus({ tone: 'error', message: result.error });
      return;
    }
    const saved = saveJournalEntry(localStorage, result.entry);
    if (!saved.ok) {
      setStatus({ tone: 'error', message: saved.error });
      return;
    }
    setEntries(saved.entries);
    setDraft({
      victory: result.entry.victory,
      failure: result.entry.failure,
      nextAction: result.entry.nextAction,
      score: result.entry.score,
    });
    setStatus({ tone: 'success', message: `Review for ${todayKey} saved.` });
  };

  const handleDelete = (date: string) => {
    const saved = deleteJournalEntry(localStorage, date);
    if (!saved.ok) {
      setStatus({ tone: 'error', message: saved.error });
      return;
    }
    setEntries(saved.entries);
    if (date === todayKey) setDraft(emptyDraft);
    setStatus({ tone: 'info', message: `Review for ${date} deleted.` });
  };

  return (
    <section id="journal" className="max-w-4xl mx-auto mb-20 px-6 scroll-mt-6">
      <div className="bg-surface-100/60 backdrop-blur-md rounded-2xl border border-white/5 shadow-2xl p-6 md:p-10">
        <div className="flex items-start gap-4 mb-6">
          <NotebookPen className="text-primary shrink-0 mt-1" size={28} aria-hidden="true" />
          <div>
            <h2 className="text-2xl md:text-3xl font-bold uppercase tracking-tight text-white font-heading">
              The Evening Review
            </h2>
            <p className="text-text-secondary mt-2">
              End the day like a Stoic: audit your actions, score your discipline, and choose tomorrow's first strike.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {FIELDS.map((field) => (
            <label key={field.key} className="block">
              <span className="block text-sm font-bold uppercase tracking-wider text-white mb-2">
                {field.label}
              </span>
              <textarea
                value={draft[field.key]}
                onChange={(event) => updateText(field.key, event)}
                placeholder={field.placeholder}
                maxLength={MAX_TEXT_LENGTH}
                rows={2}
                className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-white placeholder:text-text-secondary/60 focus:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </label>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold uppercase tracking-wider text-white">Discipline score</span>
          <div className="flex gap-2" role="group" aria-label="Discipline score">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                aria-pressed={draft.score === score}
                onClick={() => setDraft((prev) => ({ ...prev, score }))}
                className={`w-10 h-10 rounded-lg font-bold border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  draft.score === score
                    ? 'bg-primary text-black border-primary'
                    : 'bg-white/5 text-white border-white/10 hover:bg-white/10'
                }`}
              >
                {score}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-4">
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-black rounded-lg font-bold uppercase tracking-wide hover:brightness-110 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Save size={18} aria-hidden="true" /> Save Review
          </button>
        </div>

        {status && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-5 flex items-center gap-2 text-sm rounded-lg px-4 py-3 border ${
              status.tone === 'error'
                ? 'text-red-300 border-red-500/30 bg-red-500/10'
                : status.tone === 'success'
                  ? 'text-green-300 border-green-500/30 bg-green-500/10'
                  : 'text-text-secondary border-white/10 bg-white/5'
            }`}
          >
            {status.tone === 'error' ? (
              <AlertTriangle size={16} aria-hidden="true" />
            ) : status.tone === 'success' ? (
              <CheckCircle2 size={16} aria-hidden="true" />
            ) : null}
            <span>{status.message}</span>
          </div>
        )}

        <JournalHistory entries={entries} today={today} onDelete={handleDelete} />
      </div>
    </section>
  );
};

export default Journal;
