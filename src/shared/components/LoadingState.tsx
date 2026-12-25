import { LoaderCircle } from 'lucide-react';
import { cn } from './ui/utils';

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
      className={cn('flex min-h-[160px] flex-col items-center justify-center gap-3 px-5 py-8 text-center', className)}
      role="status"
      aria-live="polite"
    >
      <LoaderCircle size={size} className="animate-spin text-muted-foreground" aria-hidden="true" />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
