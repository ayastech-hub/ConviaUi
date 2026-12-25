import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  leading,
  trailing,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={['flex min-w-0 items-center gap-3 px-5 pb-4', className]
        .filter(Boolean)
        .join(' ')}
    >
      {leading}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-extrabold leading-tight tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>
      {trailing}
    </header>
  );
}
