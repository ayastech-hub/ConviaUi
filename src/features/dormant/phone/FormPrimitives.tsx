/**
 * DORMANT FEATURE — intentionally not imported by production screens.
 * Preserve for possible future product re-evaluation; do not expose or activate without security and backend review.
 */
import type { ReactNode } from 'react';

interface InputFieldProps {
  icon: ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  trailing?: ReactNode;
}

/** A single icon + text-input row used throughout the credentials/phone forms. */
export function InputField({ icon, type, placeholder, value, onChange, trailing }: InputFieldProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 rounded-[14px] glass-card" style={{ border: '1px solid var(--border)' }}>
      {icon}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 bg-transparent outline-none"
        style={{ color: 'var(--foreground)', fontSize: 15 }}
      />
      {trailing}
    </div>
  );
}
