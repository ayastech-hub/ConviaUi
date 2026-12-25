import { LoaderCircle } from 'lucide-react';

interface LoadingStateProps {
  label?: string;
  className?: string;
  size?: number;
}

export function LoadingState({
  label = 'Loading…',
  className,
  size = 22,
}: LoadingStateProps) {
  return (
    <div
      className={['flex min-h-[160px] flex-col items-center justify-center gap-3 px-5 py-8 text-center', className]
        .filter(Boolean)
        .join(' ')}
      role="status"
      aria-live="polite"
    >
      <LoaderCircle size={size} className="animate-spin text-muted-foreground" aria-hidden="true" />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
