import { useState } from 'react';
import { api } from '../../../shared/api/client';
import { sendEmailOtp } from '../../../shared/api/auth';

const field = 'w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4';

export function ResetPasswordScreen({ goBack }: { goBack: () => void }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true); setNote('');
    try {
      if (step === 'email') { await sendEmailOtp(email.trim(), 'reset'); setStep('code'); }
      else { await api.post('/auth/password/reset-with-code', { email: email.trim(), code, newPassword: password }, { auth: false }); setStep('done'); }
    } catch (e) { setNote(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }
  const ready = step === 'email' ? email.includes('@') : code.length >= 6 && password.length >= 8;
  return (
    <div className="h-full overflow-y-auto px-4 pt-[calc(env(safe-area-inset-top)+16px)] space-y-3 text-[var(--foreground)]">
      <button onClick={goBack} className="py-2 text-sm text-[var(--muted-foreground)]">← Back</button>
      <h1 className="text-2xl font-bold">Reset password</h1>
      {step === 'done' ? <p>Password changed. Sign in with your new password. Cash-outs are paused for a short time for your safety.</p> : (
        <>
          <input className={field} type="email" placeholder="Email" value={email} disabled={step === 'code'} onChange={(e) => setEmail(e.target.value)} />
          {step === 'code' && <>
            <input className={field} inputMode="numeric" maxLength={8} placeholder="Code from your email" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
            <input className={field} type="password" placeholder="New password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} />
          </>}
          {note && <p role="alert" className="text-sm text-red-500">{note}</p>}
          <button disabled={busy || !ready} onClick={submit} className="w-full rounded-2xl bg-[var(--foreground)] py-4 font-semibold text-[var(--background)] disabled:opacity-40">
            {busy ? 'Please wait…' : step === 'email' ? 'Send code' : 'Change password'}
          </button>
        </>
      )}
    </div>
  );
}
