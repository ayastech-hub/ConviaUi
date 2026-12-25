import { Children, useId, type ReactNode } from 'react';

interface ListSectionProps {
  title?: string;
  children: ReactNode;
}

export function ListSection({ title, children }: ListSectionProps) {
  const headingId = useId();
  const items = Children.toArray(children);

  return (
    <section className="mb-5" aria-labelledby={title ? headingId : undefined}>
      {title && (
        <h2
          id={headingId}
          className="mb-2.5 px-0.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          {title}
        </h2>
      )}
      <div className="overflow-hidden rounded-[20px] border border-border bg-card">
        {items.map((item, index) => (
          <div
            key={index}
            className={index < items.length - 1 ? 'border-b border-border' : undefined}
          >
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}
