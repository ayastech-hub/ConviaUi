import type { CSSProperties, ReactNode } from 'react';
import { cn } from './ui/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function PageHeader({
  title,
  subtitle,
  leading,
  trailing,
  className,
  style,
}: PageHeaderProps) {
  return (
    <header
      style={style}
      className={cn('flex min-w-0 items-center gap-3 px-5 pb-4', className)}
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
