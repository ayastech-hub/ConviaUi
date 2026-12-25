import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ChevronRight } from 'lucide-react';

interface ListRowProps {
  icon: LucideIcon;
  label: string;
  desc?: string;
  onClick?: () => void;
  trailing?: ReactNode;
}

export function ListRow({ icon: Icon, label, desc, onClick, trailing }: ListRowProps) {
  const content = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted">
        <Icon size={17} style={{ color: 'var(--foreground)' }} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        {desc && <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{desc}</span>}
      </span>
    </>
  );

  return (
    <div className="flex w-full items-center gap-3 px-4 py-3.5">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {content}
          {!trailing && <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{content}</div>
      )}
      {trailing && <div className="shrink-0">{trailing}</div>}
    </div>
  );
}
