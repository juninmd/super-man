import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { AlertTriangle, Download, ShieldCheck, Upload } from 'lucide-react';
import {
  applyBackup,
  createBackup,
  parseBackup,
  serializeBackup,
  summarizeBackup,
} from '../lib/backup';
import type { BackupFile, BackupSummary } from '../lib/backup';

const MAX_BACKUP_BYTES = 100_000;
const STATUS_TONE = {
  info: 'text-text-secondary border-white/10 bg-white/5',
  success: 'text-green-300 border-green-500/30 bg-green-500/10',
  error: 'text-red-300 border-red-500/30 bg-red-500/10',
} as const;

interface PendingImport {
  backup: BackupFile;
  fileName: string;
}

interface StatusMessage {
  tone: keyof typeof STATUS_TONE;
  message: string;
}

const readCurrentSummary = (): BackupSummary | null => {
  try {
    return summarizeBackup(createBackup(localStorage));
  } catch {
    return null;
  }
};

const DataVault = () => {
  const [summary, setSummary] = useState<BackupSummary | null>(readCurrentSummary);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [status, setStatus] = useState<StatusMessage | null>(null);

  const handleExport = () => {
    try {
      const backup = createBackup(localStorage);
      const blob = new Blob([serializeBackup(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mqsculus-backup-${backup.exportedAt.slice(0, 10)}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setSummary(summarizeBackup(backup));
      setStatus({
        tone: 'success',
        message: `Backup exported with ${Object.keys(backup.data).length} saved fields.`,
      });
    } catch {
      setStatus({ tone: 'error', message: 'Could not read browser storage to export a backup.' });
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    setPendingImport(null); setStatus(null);
    if (!file) return;

    if (file.size > MAX_BACKUP_BYTES) {
      setStatus({ tone: 'error', message: 'Backup file is too large (maximum 100 KB).' });
      return;
    }
    try {
      const result = parseBackup(await file.text());
      if (!result.ok) {
        setStatus({ tone: 'error', message: result.error });
        return;
      }
      setPendingImport({ backup: result.backup, fileName: file.name });
      setStatus({ tone: 'info', message: 'Backup validated. Review and confirm to restore.' });
    } catch {
      setStatus({ tone: 'error', message: 'Could not read the selected file.' });
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    const result = applyBackup(pendingImport.backup, localStorage);
    if (!result.ok) {
      setStatus({ tone: 'error', message: result.error });
      return;
    }
    setSummary(summarizeBackup(pendingImport.backup)); setPendingImport(null);
    setStatus({ tone: 'success', message: 'Backup restored. Reloading to apply your progress...' });
    window.setTimeout(() => window.location.reload(), 400);
  };

  const pendingSummary = pendingImport ? summarizeBackup(pendingImport.backup) : null;
  const summaryCards = summary
    ? [
        ['Streak', `${summary.streak} days`],
        ['Habits done today', String(summary.completedHabits)],
        ['Memento Mori', summary.hasBirthDate ? 'Date saved' : 'Not set'],
      ]
    : [];

  return (
    <section id="vault" className="max-w-4xl mx-auto mb-20 px-6 scroll-mt-6">
      <div className="bg-surface-100/60 backdrop-blur-md rounded-2xl border border-white/5 shadow-2xl p-6 md:p-10">
        <div className="flex items-start gap-4 mb-6">
          <ShieldCheck className="text-primary shrink-0 mt-1" size={28} />
          <div>
            <h2 className="text-2xl md:text-3xl font-bold uppercase tracking-tight text-white font-heading">
              The Vault
            </h2>
            <p className="text-text-secondary mt-2">
              Progress lives only in this browser. Export a local JSON backup before clearing data or switching devices, and restore it anytime.
            </p>
          </div>
        </div>

        {summaryCards.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 text-sm">
            {summaryCards.map(([label, value]) => (
              <div key={label} className="bg-black/30 border border-white/5 rounded-xl p-4">
                <span className="block text-text-secondary uppercase tracking-wider text-xs mb-1">{label}</span>
                <span className="text-white font-bold text-lg">{value}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-black rounded-lg font-bold uppercase tracking-wide hover:brightness-110 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Download size={18} /> Export Backup
          </button>
          <label className="flex items-center justify-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-all cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-primary">
            <Upload size={18} /> Import Backup
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Import backup JSON file"
            />
          </label>
        </div>

        {pendingImport && pendingSummary && (
          <div className="mt-6 p-5 rounded-xl border border-primary/30 bg-primary/5">
            <p className="text-white font-semibold">Restore {pendingImport.fileName}?</p>
            <p className="text-text-secondary text-sm mt-1">
              Includes {Object.keys(pendingImport.backup.data).length} saved fields, completed habits: {pendingSummary.completedHabits}, streak: {pendingSummary.streak} days. Current progress will be replaced.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-4">
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-5 py-2 bg-primary text-black rounded-lg font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Confirm Restore
              </button>
              <button
                type="button"
                onClick={() => { setPendingImport(null); setStatus(null); }}
                className="px-5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {status && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-6 flex items-center gap-2 text-sm rounded-lg px-4 py-3 border ${STATUS_TONE[status.tone]}`}
          >
            {status.tone === 'error' && <AlertTriangle size={16} aria-hidden="true" />}
            <span>{status.message}</span>
          </div>
        )}
      </div>
    </section>
  );
};

export default DataVault;
