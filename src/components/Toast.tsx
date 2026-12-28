import { useEffect, useState } from 'react';
import { CheckCircle, Info, AlertTriangle, X } from 'lucide-react';

export interface Toast {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning';
}

interface ToastContainerProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

const VISIBLE_MS = 5000;

const LOOKS = {
  info: { icon: Info, color: 'var(--primary-color)' },
  success: { icon: CheckCircle, color: 'var(--success-color)' },
  warning: { icon: AlertTriangle, color: 'var(--warning-color)' },
};

// The live region stays on the page: screen readers skip one that is inserted already filled.
const ToastContainer = ({ toasts, onDismiss }: ToastContainerProps) => (
  <div
    id="toast-container"
    role="log"
    aria-live="polite"
    aria-label="Notifications"
    className="fixed z-[2000] bottom-4 inset-x-4 sm:left-auto sm:right-8 sm:bottom-8 sm:w-96 flex flex-col gap-2.5"
  >
    {toasts.map((toast) => (
      <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
    ))}
  </div>
);

const ToastItem = ({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) => {
  const [isPaused, setIsPaused] = useState(false);
  const { icon: Icon, color } = LOOKS[toast.type];

  useEffect(() => {
    if (isPaused) return;
    const timer = setTimeout(() => onDismiss(toast.id), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [isPaused, onDismiss, toast.id]);

  return (
    <div
      onClick={() => onDismiss(toast.id)}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="flex items-center justify-between gap-4 rounded-xl border border-l-4 border-white/10 bg-surface-100 text-white px-5 py-4 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
      style={{ borderLeftColor: color, animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}
    >
      <div className="flex items-center gap-3">
        <Icon size={20} color={color} className="shrink-0" aria-hidden="true" />
        <span>{toast.message}</span>
      </div>
      {/* The clickable div is unreachable by keyboard; this button is the accessible dismiss control. */}
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(toast.id);
        }}
        className="shrink-0 rounded p-1 text-text-secondary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
};

export default ToastContainer;
