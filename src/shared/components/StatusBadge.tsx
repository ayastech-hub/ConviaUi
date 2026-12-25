import { Badge } from './ui/badge';

export type AppStatus =
  | 'completed'
  | 'processing'
  | 'pending'
  | 'failed'
  | 'cancelled'
  | 'reversed'
  | 'active'
  | 'inactive'
  | 'unavailable'
  | 'verified'
  | 'review'
  | 'open'
  | 'expired';

const STATUS_META: Record<AppStatus, { label: string; className: string }> = {
  completed: { label: 'Completed', className: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  processing: { label: 'Processing', className: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  pending: { label: 'Pending', className: 'border-border bg-muted text-muted-foreground' },
  failed: { label: 'Failed', className: 'border-destructive/25 bg-destructive/10 text-destructive' },
  cancelled: { label: 'Cancelled', className: 'border-border bg-muted text-muted-foreground' },
  reversed: { label: 'Reversed', className: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  active: { label: 'Active', className: 'border-foreground/15 bg-foreground/5 text-foreground' },
  inactive: { label: 'Inactive', className: 'border-border bg-muted text-muted-foreground' },
  unavailable: { label: 'Unavailable', className: 'border-border bg-muted text-muted-foreground' },
  verified: { label: 'Verified', className: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  review: { label: 'In review', className: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  open: { label: 'Open', className: 'border-foreground/15 bg-foreground/5 text-foreground' },
  expired: { label: 'Expired', className: 'border-border bg-muted text-muted-foreground' },
};

interface StatusBadgeProps {
  status: AppStatus;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const meta = STATUS_META[status];

  return (
    <Badge
      variant="outline"
      data-status={status}
      className={['rounded-full px-2.5 py-1 text-[11px] font-semibold', meta.className, className]
        .filter(Boolean)
        .join(' ')}
    >
      {label ?? meta.label}
    </Badge>
  );
}
