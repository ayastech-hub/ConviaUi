import type { ReactNode } from 'react';

interface PageShellProps {
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  contentClassName?: string;
  scrollable?: boolean;
}

export function PageShell({
  children,
  footer,
  className,
  contentClassName,
  scrollable = true,
}: PageShellProps) {
  return (
    <main
      className={['flex h-full min-h-0 flex-col bg-background text-foreground', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={[
          'min-h-0 flex-1',
          scrollable ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden',
          contentClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>
      {footer && (
        <div className="shrink-0 border-t border-border bg-background px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {footer}
        </div>
      )}
    </main>
  );
}
