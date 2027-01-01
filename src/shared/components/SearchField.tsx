import { useId } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from './ui/input';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Search',
  label = 'Search',
  disabled = false,
  autoFocus = false,
}: SearchFieldProps) {
  const id = useId();

  return (
    <div className="relative flex h-12 items-center rounded-2xl border border-border bg-muted/70 px-3 transition-colors focus-within:border-foreground/40 focus-within:bg-card">
      <Search size={17} className="shrink-0 text-muted-foreground" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">{label}</label>
      <Input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        disabled={disabled}
        autoFocus={autoFocus}
        className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-sm shadow-none focus-visible:ring-0"
      />
      {value && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
