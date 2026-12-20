import { AlertCircle, Check, Info } from 'lucide-react';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'ok' | 'warn' | 'info';
}

interface ToastsProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export function Toasts({ toasts, onDismiss }: ToastsProps) {
  return (
    <div className="toast-region" role="status" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = toast.tone === 'warn' ? AlertCircle : toast.tone === 'info' ? Info : Check;
        return (
          <div key={toast.id} className={`toast toast--${toast.tone}`}>
            <Icon size={15} strokeWidth={2} aria-hidden="true" />
            <span>{toast.message}</span>
            <button type="button" className="toast-close" onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
