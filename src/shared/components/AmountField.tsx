import type { ChangeEvent } from 'react';
import { Input } from './ui/input';
import { FormField } from './FormField';

interface AmountFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  currency?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function AmountField({
  id,
  label,
  value,
  onChange,
  currency,
  hint,
  error,
  placeholder = '0.00',
  disabled = false,
  autoFocus = false,
}: AmountFieldProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error}>
      <div className="flex h-14 items-center gap-3 rounded-2xl border border-input bg-input-background px-4 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className="h-full min-w-0 flex-1 border-0 bg-transparent px-0 text-xl font-semibold shadow-none focus-visible:ring-0"
        />
        {currency && (
          <span className="shrink-0 rounded-lg bg-background px-2.5 py-1.5 text-xs font-bold text-muted-foreground">
            {currency}
          </span>
        )}
      </div>
    </FormField>
  );
}
