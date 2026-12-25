import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';

type AlertTone = 'info' | 'success' | 'warning' | 'error';

interface InlineAlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  action?: ReactNode;
}

const TONE: Record<AlertTone, { icon: typeof Info; className: string }> = {
  info: { icon: Info, className: 'border-border bg-muted/70 text-foreground' },
  success: { icon: CheckCircle2, className: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300' },
  warning: { icon: TriangleAlert, className: 'border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300' },
  error: { icon: AlertCircle, className: 'border-destructive/25 bg-destructive/10 text-destructive' },
};

export function InlineAlert({
  tone = 'info',
  title,
  children,
  onDismiss,
  action,
}: InlineAlertProps) {
  const meta = TONE[tone];
  const Icon = meta.icon;
  const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';

  return (
    <div
      role={role}
      className={['flex items-start gap-3 rounded-2xl border p-3.5', meta.className].join(' ')}
    >
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="text-sm font-bold">{title}</p>}
        <div className={title ? 'mt-1 text-xs leading-relaxed opacity-85' : 'text-sm leading-relaxed'}>
          {children}
        </div>
        {action && <div className="mt-3">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="flex size-7 shrink-0 items-center justify-center rounded-full opacity-70 hover:bg-black/5 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
