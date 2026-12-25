import { motion } from 'motion/react';

interface OtpStepProps {
  destination: string;
  otp: string[];
  setOtp: (otp: string[]) => void;
  loading: boolean;
  error: string;
  onSubmit: () => void;
  onResend?: () => void;
  variant?: 'email' | 'authenticator';
}

export function OtpStep({ destination, otp, setOtp, loading, error, onSubmit, onResend, variant = 'email' }: OtpStepProps) {
  const code = otp.join('').slice(0, 6);

  return (
    <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <p className="text-center mb-1" style={{ color: 'var(--foreground)', fontWeight: 700, fontSize: 17 }}>
        {variant === 'authenticator' ? 'Verify your sign-in' : 'Verify your email'}
      </p>
      <p className="text-center mb-6" style={{ color: 'var(--muted-foreground)', fontSize: 13, lineHeight: 1.45 }}>
        {variant === 'authenticator' ? 'Enter the 6-digit code from' : 'Enter the 6-digit code sent to'}
        <br />
        <span style={{ color: 'var(--foreground)', fontWeight: 600 }}>{destination}</span>
      </p>

      <label htmlFor="signup-verification-code" className="block mb-4">
        <span className="sr-only">6-digit verification code</span>
        <input
          id="signup-verification-code"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          enterKeyHint="done"
          maxLength={6}
          value={code}
          onChange={(event) => setOtp(Array.from(event.target.value.replace(/\D/g, '').slice(0, 6)))}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && code.length === 6 && !loading) onSubmit();
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'signup-otp-error' : 'signup-otp-help'}
          className="w-full h-14 rounded-2xl text-center tabular-nums outline-none"
          style={{
            background: 'var(--muted)',
            border: `1.5px solid ${error ? 'var(--destructive)' : 'var(--border)'}`,
            color: 'var(--foreground)',
            fontWeight: 750,
            fontSize: 22,
            letterSpacing: '0.45em',
          }}
        />
      </label>
      <p id="signup-otp-help" className="text-center mb-4" style={{ color: 'var(--muted-foreground)', fontSize: 11 }}>
        {variant === 'authenticator' ? 'Open your authenticator app to get the current code.' : 'You can paste the full code from your message.'}
      </p>

      {error && (
        <p id="signup-otp-error" role="alert" className="text-center mb-3" style={{ color: 'var(--destructive)', fontSize: 13 }}>
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={loading || code.length !== 6}
        onClick={onSubmit}
        className="w-full py-3.5 rounded-full font-bold text-[15px] mb-3"
        style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', opacity: loading || code.length !== 6 ? 0.55 : 1 }}
      >
        {loading ? 'Verifying…' : variant === 'authenticator' ? 'Verify & sign in' : 'Verify & continue'}
      </button>

      {onResend && (
        <button
          type="button"
          disabled={loading}
          onClick={onResend}
          className="w-full text-center text-sm font-semibold disabled:opacity-50"
          style={{ color: 'var(--primary)' }}
        >
          Resend code
        </button>
      )}
    </motion.div>
  );
}
