import { useId, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { FormField } from '../../../shared/components/FormField';
import { Input } from '../../../shared/components/ui/input';
import { Textarea } from '../../../shared/components/ui/textarea';

interface ProfileFormFieldProps {
  label: string;
  icon: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
  trailing?: ReactNode;
  borderColor?: string;
  readOnly?: boolean;
  disabled?: boolean;
  multiline?: boolean;
  maxLength?: number;
}

export function ProfileFormField({
  label,
  icon: Icon,
  value,
  onChange,
  type = 'text',
  placeholder,
  hint,
  trailing,
  borderColor,
  readOnly,
  disabled,
  multiline,
  maxLength,
}: ProfileFormFieldProps) {
  const id = useId();
  const locked = readOnly || disabled;

  return (
    <FormField label={label} htmlFor={id} hint={hint}>
      <div
        className={['flex min-w-0 gap-3 rounded-[14px] p-3.5', multiline ? 'items-start' : 'items-center']
          .filter(Boolean)
          .join(' ')}
        style={{
          background: locked ? 'var(--muted)' : 'var(--card)',
          border: `1px solid ${borderColor ?? 'var(--border)'}`,
        }}
      >
        <Icon
          size={18}
          className="shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        {multiline ? (
          <Textarea
            id={id}
            value={value}
            readOnly={locked}
            maxLength={maxLength}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            rows={3}
            className="min-h-20 flex-1 resize-none border-0 bg-transparent p-0 text-[15px] font-medium leading-relaxed shadow-none focus-visible:ring-0"
          />
        ) : (
          <Input
            id={id}
            type={type}
            value={value}
            readOnly={locked}
            maxLength={maxLength}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            className="h-auto min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] font-medium shadow-none focus-visible:ring-0"
          />
        )}
        {trailing}
      </div>
    </FormField>
  );
}
