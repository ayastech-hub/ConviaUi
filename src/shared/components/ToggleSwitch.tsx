import { motion } from 'motion/react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label?: string;
}

/** The pill-shaped on/off switch used across Settings rows. */
export function ToggleSwitch({ checked, onChange, disabled = false, label }: ToggleSwitchProps) {
  return (
    <motion.button
      type="button"
      whileTap={disabled ? undefined : { scale: 0.9 }}
      disabled={disabled}
      aria-label={label}
      aria-pressed={checked}
      onClick={(event) => {
        event.stopPropagation();
        if (!disabled) onChange();
      }}
      className="w-12 h-7 rounded-full flex items-center px-1 transition-colors disabled:cursor-not-allowed disabled:opacity-45"
      style={{ background: checked ? 'var(--primary)' : 'var(--switch-background)', justifyContent: checked ? 'flex-end' : 'flex-start' }}
    >
      <div className="w-5 h-5 rounded-full bg-white" />
    </motion.button>
  );
}
