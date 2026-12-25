import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Lock, ArrowLeft } from 'lucide-react';
import { PinBoxes } from './PinBoxes';

/** Shared full-page PIN chrome — centered, not a bottom sheet. */
export function PinFullScreenShell({
  title,
  subtitle,
  onBack,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col"
      style={{ background: 'var(--background)' }}
    >
      <div className="px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 flex items-center">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}
            aria-label="Back"
          >
            <ArrowLeft size={18} style={{ color: 'var(--foreground)' }} />
          </button>
        ) : (
          <div className="w-10" />
        )}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="w-full max-w-sm flex flex-col items-center"
        >
          <div
            className="w-16 h-16 rounded-[20px] flex items-center justify-center mb-6"
            style={{
              background: 'color-mix(in oklab, var(--primary) 14%, var(--card))',
              border: '1px solid color-mix(in oklab, var(--primary) 28%, var(--border))',
            }}
          >
            <Lock size={26} style={{ color: 'var(--primary)' }} />
          </div>
          <h1
            style={{
              color: 'var(--foreground)',
              fontWeight: 800,
              fontSize: 22,
              letterSpacing: -0.3,
              marginBottom: 8,
              textAlign: 'center',
            }}
          >
            {title}
          </h1>
          {subtitle && (
            <p
              style={{
                color: 'var(--muted-foreground)',
                fontSize: 14,
                lineHeight: 1.45,
                textAlign: 'center',
                marginBottom: 28,
                maxWidth: 280,
              }}
            >
              {subtitle}
            </p>
          )}
          {children}
          {footer}
        </motion.div>
      </div>
    </div>
  );
}

interface EnterPinProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  error?: string | null;
  busy?: boolean;
  onSubmit: (pin: string) => void;
  onCancel: () => void;
}

/** Full-page enter PIN (withdraw / pay / etc). Submits only with 6 digits. */
export function EnterPinFullScreen({
  open,
  title = 'Confirm with PIN',
  subtitle = 'Enter your 6-digit transaction PIN',
  error,
  busy,
  onSubmit,
  onCancel,
}: EnterPinProps) {
  const [pin, setPin] = useState<string[]>(Array(6).fill(''));
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPin(Array(6).fill(''));
      setLocalError(null);
    }
  }, [open]);

  if (!open) return null;

  const joined = pin.join('');
  const complete = /^\d{6}$/.test(joined);
  const showError = localError || error;

  const trySubmit = (digits: string) => {
    if (!/^\d{6}$/.test(digits) || busy) return;
    setLocalError(null);
    onSubmit(digits);
  };

  return (
    <PinFullScreenShell title={title} subtitle={subtitle} onBack={onCancel}>
      <PinBoxes
        value={pin}
        onChange={(next) => {
          setPin(next);
          setLocalError(null);
        }}
        error={showError || undefined}
        length={6}
      />
      <button
        type="button"
        disabled={!complete || busy}
        onClick={() => trySubmit(joined)}
        className="w-full h-12 rounded-full font-bold text-[15px] mt-8"
        style={{
          background: complete && !busy ? 'var(--primary)' : 'var(--muted)',
          color: complete && !busy ? 'var(--primary-foreground, #fff)' : 'var(--muted-foreground)',
        }}
      >
        {busy ? 'Please wait…' : 'Continue'}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className="w-full h-11 rounded-full font-semibold text-[14px] mt-2"
        style={{ color: 'var(--muted-foreground)' }}
      >
        Cancel
      </button>
    </PinFullScreenShell>
  );
}

