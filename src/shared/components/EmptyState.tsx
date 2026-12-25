import type { ReactNode, ComponentType, SVGProps } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon: Icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={['flex min-h-[220px] flex-col items-center justify-center px-6 py-10 text-center', className]
        .filter(Boolean)
        .join(' ')}
      aria-live="polite"
    >
      {Icon && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-border bg-muted text-muted-foreground">
          <Icon width={22} height={22} aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}
