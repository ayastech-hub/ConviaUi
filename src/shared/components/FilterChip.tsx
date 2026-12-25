import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface FilterChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  selected: boolean;
  children: ReactNode;
}

export function FilterChip({
  selected,
  children,
  className,
  ...props
}: FilterChipProps) {
  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      aria-pressed={selected}
      data-selected={selected}
      className={[
        'inline-flex min-h-9 items-center justify-center rounded-full border px-3.5 text-xs font-semibold transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        selected
          ? 'border-foreground bg-foreground text-background shadow-sm'
          : 'border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  );
}
