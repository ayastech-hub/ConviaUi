import { useEffect, useId, useRef } from 'react';

interface PinBoxesProps {
  length?: number;
  value: string[];
  onChange: (next: string[]) => void;
  error?: string;
  autoFocus?: boolean;
  label?: string;
}

/** One accessible numeric input with a segmented visual PIN indicator. */
export function PinBoxes({
  length = 6,
  value,
  onChange,
  error,
  autoFocus = true,
  label = '6-digit PIN',
}: PinBoxesProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const joined = value.join('').replace(/\D/g, '').slice(0, length);
  const digits = Array.from({ length }, (_, index) => joined[index] || '');
  const errorId = `pin-error-${id}`;

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const update = (raw: string) => {
    onChange(Array.from(raw.replace(/\D/g, '').slice(0, length)));
  };

  return (
    <div className="w-full">
      <div
        className="relative flex justify-center gap-2.5"
        onClick={() => inputRef.current?.focus()}
      >
        <div className="flex justify-center gap-2.5 pointer-events-none" aria-hidden="true">
          {digits.map((digit, index) => (
            <div
              key={index}
              className="w-12 h-14 rounded-2xl flex items-center justify-center"
              style={{
                background: 'var(--card)',
                border: `1.5px solid ${error ? 'var(--destructive)' : index === joined.length ? 'var(--foreground)' : 'var(--border)'}`,
                boxShadow: error ? '0 0 0 1px color-mix(in oklab, var(--destructive) 30%, transparent)' : undefined,
                color: 'var(--foreground)',
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              {digit ? '•' : ''}
            </div>
          ))}
        </div>
        <input
          ref={inputRef}
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={length}
          value={joined}
          onChange={(event) => update(event.target.value)}
          aria-label={label}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="absolute inset-0 w-full h-full opacity-[0.01] cursor-text"
          style={{ color: 'transparent', caretColor: 'transparent' }}
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-center mt-3" style={{ color: 'var(--destructive)', fontSize: 13 }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
