import { useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { FormField } from './FormField';
import { Button } from './ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from './ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from './ui/popover';

export interface SearchableSelectOption {
  value: string;
  label: string;
  keywords?: string[];
  disabled?: boolean;
}

interface SearchableSelectProps {
  id: string;
  label: string;
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

export function SearchableSelect({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search options…',
  emptyLabel = 'No options found.',
  hint,
  error,
  disabled = false,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
            disabled={disabled}
            className="h-12 w-full justify-between rounded-2xl border-input bg-input-background px-4 text-left text-sm font-medium"
          >
            <span className={selected ? 'truncate text-foreground' : 'truncate text-muted-foreground'}>
              {selected?.label ?? placeholder}
            </span>
            <ChevronsUpDown size={16} className="ml-2 shrink-0 opacity-50" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-0 overflow-hidden rounded-2xl p-0"
        >
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{emptyLabel}</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    keywords={[option.label, ...(option.keywords ?? [])]}
                    disabled={option.disabled}
                    onSelect={(selectedValue) => {
                      onChange(selectedValue);
                      setOpen(false);
                    }}
                    className="min-h-11 cursor-pointer px-3"
                  >
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    <Check
                      size={16}
                      className={value === option.value ? 'opacity-100' : 'opacity-0'}
                      aria-hidden="true"
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </FormField>
  );
}
