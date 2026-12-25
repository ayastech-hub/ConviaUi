import { useMemo, useRef } from 'react';
import { Calendar, X } from 'lucide-react';
import { FilterChip } from './FilterChip';

export type ExpiryPreset = { id: string; label: string; ms: number };

interface ExpiryPickerProps {
  presets: ExpiryPreset[];
  presetId: string;
  customDate: string;
  onPreset: (id: string) => void;
  onCustomDate: (isoDate: string) => void;
  label?: string;
}

export function ExpiryPicker({
  presets,
  presetId,
  customDate,
  onPreset,
  onCustomDate,
  label = 'Expires',
}: ExpiryPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const min = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const usingCustom = Boolean(customDate);

  const display = usingCustom
    ? formatDisplay(customDate)
    : presets.find((preset) => preset.id === presetId)?.label || presetId;

  const openPicker = () => {
    const input = inputRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') input.showPicker();
    else input.click();
  };

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs font-semibold text-muted-foreground">{label}</legend>

      <div className="mb-3 flex gap-2">
        {presets.map((preset) => (
          <FilterChip
            key={preset.id}
            selected={presetId === preset.id && !usingCustom}
            onClick={() => {
              onPreset(preset.id);
              onCustomDate('');
            }}
            className="flex-1"
          >
            {preset.label}
          </FilterChip>
        ))}
      </div>

      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={openPicker}
          className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl border px-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          style={{
            background: usingCustom ? 'var(--card)' : 'var(--muted)',
            borderColor: usingCustom ? 'var(--foreground)' : 'var(--border)',
          }}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background">
            <Calendar size={16} className="text-muted-foreground" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-muted-foreground">
              {usingCustom ? 'Custom date' : 'Or pick a date'}
            </span>
            <span className="block truncate text-sm font-semibold text-foreground">
              {usingCustom ? display : 'Choose calendar date'}
            </span>
          </span>
        </button>

        {usingCustom && (
          <button
            type="button"
            onClick={() => onCustomDate('')}
            aria-label="Clear custom expiry date"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="date"
        min={min}
        value={customDate}
        onChange={(event) => {
          if (event.target.value) onCustomDate(event.target.value);
        }}
        className="sr-only"
        aria-label="Pick expiry date"
        tabIndex={-1}
      />
    </fieldset>
  );
}

function formatDisplay(iso: string) {
  try {
    return new Date(iso + 'T12:00:00').toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}
