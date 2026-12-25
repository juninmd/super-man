import { History, Star, Trash2 } from 'lucide-react';
import { summarizeJournal } from '../lib/journal';
import type { JournalEntry } from '../lib/journal';

interface JournalHistoryProps {
  entries: JournalEntry[];
  today: Date;
  onDelete: (date: string) => void;
}

const JournalHistory = ({ entries, today, onDelete }: JournalHistoryProps) => {
  const summary = summarizeJournal(entries, today);
  const recent = entries.slice(0, 5);

  return (
    <div className="mt-8 border-t border-white/10 pt-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 text-sm">
        <div className="bg-black/30 border border-white/5 rounded-xl p-4">
          <span className="block text-text-secondary uppercase tracking-wider text-xs mb-1">Total reviews</span>
          <span className="text-white font-bold text-lg">{summary.total}</span>
        </div>
        <div className="bg-black/30 border border-white/5 rounded-xl p-4">
          <span className="block text-text-secondary uppercase tracking-wider text-xs mb-1">Last 7 days</span>
          <span className="text-white font-bold text-lg">{summary.last7Days}</span>
        </div>
        <div className="bg-black/30 border border-white/5 rounded-xl p-4">
          <span className="block text-text-secondary uppercase tracking-wider text-xs mb-1">Avg. discipline</span>
          <span className="text-primary font-bold text-lg">
            {summary.averageScore !== null ? `${summary.averageScore} / 5` : '—'}
          </span>
        </div>
      </div>

      <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-text-secondary mb-3">
        <History size={16} aria-hidden="true" /> Recent reviews
      </h3>
      {recent.length === 0 ? (
        <p className="text-text-secondary text-sm">No reviews yet. Close the day with an honest debrief.</p>
      ) : (
        <ul className="space-y-3">
          {recent.map((entry) => (
            <li
              key={entry.date}
              className="flex items-start justify-between gap-4 bg-black/30 border border-white/5 rounded-xl p-4"
            >
              <div className="min-w-0">
                <p className="text-white font-semibold flex items-center gap-2">
                  {entry.date}
                  <span className="inline-flex items-center gap-1 text-primary text-xs font-bold">
                    <Star size={12} aria-hidden="true" /> {entry.score}/5
                  </span>
                </p>
                <p className="text-text-secondary text-sm mt-1 break-words">
                  {entry.nextAction || entry.victory || entry.failure}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDelete(entry.date)}
                aria-label={`Delete review from ${entry.date}`}
                className="shrink-0 p-2 rounded-lg text-text-secondary hover:text-red-300 hover:bg-red-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default JournalHistory;
