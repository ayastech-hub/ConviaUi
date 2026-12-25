import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import * as securityApi from '../api/security';
import { ApiError } from '../api/types';
import { invalidatePinStatusCache, markPinConfigured } from '../security/ensureTransactionPin';
import { PinBoxes } from './PinBoxes';
import { PinFullScreenShell } from './PinFullScreen';

type Step = 'loading' | 'current' | 'new' | 'confirm' | 'done';

interface TransactionPinFlowProps {
  userId?: string;
  onBack: () => void;
  onComplete?: () => void;
}

export function TransactionPinFlow({ userId: userIdProp, onBack, onComplete }: TransactionPinFlowProps) {
  const { userId: authenticatedUserId } = useAuth();
  const userId = userIdProp || authenticatedUserId;
  const [step, setStep] = useState<Step>('loading');
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [currentPin, setCurrentPin] = useState<string[]>([]);
  const [newPin, setNewPin] = useState<string[]>([]);
  const [confirmPin, setConfirmPin] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadStatus = useCallback(async () => {
    if (!userId) {
      setHasPin(null);
      setStatusError('Sign in to manage your transaction PIN.');
      setStep('loading');
      return;
    }
    setStep('loading');
    setStatusError(null);
    setError(null);
    try {
      const status = await securityApi.getTransactionPinStatus(userId);
      const configured = Boolean(status.hasPin ?? status.isSet ?? status.set);
      setHasPin(configured);
      setStep(configured ? 'current' : 'new');
    } catch (err) {
      setHasPin(null);
      setStatusError(err instanceof ApiError ? err.body.message || err.message : 'Could not verify your PIN status. Try again.');
    }
  }, [userId]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const save = async () => {
    if (!userId || hasPin === null || busy) return;
    const current = currentPin.join('');
    const next = newPin.join('');
    const confirm = confirmPin.join('');

    if (hasPin && !/^\d{6}$/.test(current)) {
      setError('Enter your current 6-digit PIN.');
      setStep('current');
      return;
    }
    if (!/^\d{6}$/.test(next)) {
      setError('Your new PIN must contain exactly 6 digits.');
      setStep('new');
      return;
    }
    if (/^(\\d)\\1{5}$/.test(next) || next === '123456') {
      setError('Choose a less predictable 6-digit PIN.');
      setNewPin([]);
      setConfirmPin([]);
      setStep('new');
      return;
    }
    if (next !== confirm) {
      setError('The PINs do not match. Try again.');
      setConfirmPin([]);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (hasPin) {
        await securityApi.changeTransactionPin(userId, { currentPin: current, newPin: next });
      } else {
        await securityApi.setTransactionPin(userId, next);
      }
      invalidatePinStatusCache();
      markPinConfigured(userId);
      setStep('done');
    } catch (err) {
      const code = err instanceof ApiError ? String(err.code || err.body?.code || '').toLowerCase() : '';
      const message = err instanceof ApiError ? err.body.message || err.message : 'Could not update your transaction PIN. Please try again.';
      setError(message);
      if (code === 'invalid' || code === 'locked') {
        setCurrentPin([]);
        setStep('current');
      } else if (code === 'weak') {
        setNewPin([]);
        setConfirmPin([]);
        setStep('new');
      } else if (code === 'already_set') {
        await loadStatus();
        setError('A transaction PIN already exists. Enter your current PIN to change it.');
      }
    } finally {
      setBusy(false);
    }
  };

  const title = step === 'loading'
    ? 'Transaction PIN'
    : step === 'done'
      ? (hasPin ? 'Transaction PIN updated' : 'Transaction PIN set')
    : step === 'current'
      ? 'Confirm current PIN'
      : step === 'confirm'
        ? 'Confirm your new PIN'
        : 'Create transaction PIN';

  const subtitle = step === 'loading'
    ? 'Verifying your current PIN status…'
    : step === 'done'
      ? 'Your PIN has been saved.'
    : step === 'current'
      ? 'Enter your current 6-digit PIN to continue.'
      : step === 'new'
        ? 'Choose a new 6-digit PIN to protect payments and withdrawals.'
        : 'Enter the same 6-digit PIN again to confirm.';

  return (
    <PinFullScreenShell title={title} subtitle={subtitle} onBack={onBack}>
      {step === 'loading' ? (
        <div className="flex flex-col items-center gap-3 py-8">
          {statusError ? (
            <>
              <p role="alert" className="text-center" style={{ color: 'var(--destructive)', fontSize: 13 }}>{statusError}</p>
              <button type="button" onClick={() => void loadStatus()} className="w-full h-11 rounded-full font-semibold" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>
                Retry
              </button>
            </>
          ) : (
            <div role="status" aria-live="polite" className="flex flex-col items-center gap-3">
              <Loader size={22} className="animate-spin" style={{ color: 'var(--muted-foreground)' }} />
              <p style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>Checking PIN status…</p>
            </div>
          )}
        </div>
      ) : step === 'done' ? (
        <div className="flex flex-col items-center gap-5">
          <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'color-mix(in oklab, var(--positive) 16%, var(--card))', border: '1px solid color-mix(in oklab, var(--positive) 35%, var(--border))' }}>
            <CheckCircle2 size={30} style={{ color: 'var(--positive)' }} />
          </div>
          <button
            type="button"
            onClick={() => (onComplete ? onComplete() : onBack())}
            className="w-full h-12 rounded-full font-bold"
            style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
          >
            Done
          </button>
        </div>
      ) : (
        <div className="w-full">
          {error && <p role="alert" className="text-center mb-3" style={{ color: 'var(--destructive)', fontSize: 13 }}>{error}</p>}
          {step === 'current' && (
            <>
              <PinBoxes value={currentPin} onChange={(next) => { setCurrentPin(next); setError(null); }} label="Current 6-digit transaction PIN" />
              <button
                type="button"
                disabled={currentPin.length !== 6}
                onClick={() => { setError(null); setNewPin([]); setConfirmPin([]); setStep('new'); }}
                className="w-full h-12 rounded-full font-bold mt-8 disabled:opacity-50"
                style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                Continue
              </button>
            </>
          )}
          {step === 'new' && (
            <>
              <PinBoxes value={newPin} onChange={(next) => { setNewPin(next); setError(null); }} label="New 6-digit transaction PIN" />
              <button
                type="button"
                disabled={newPin.length !== 6}
                onClick={() => { setError(null); setConfirmPin([]); setStep('confirm'); }}
                className="w-full h-12 rounded-full font-bold mt-8 disabled:opacity-50"
                style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                Continue
              </button>
              {hasPin && (
                <button type="button" onClick={() => { setError(null); setStep('current'); }} className="w-full mt-2 py-2 text-sm font-semibold" style={{ color: 'var(--muted-foreground)' }}>Back to current PIN</button>
              )}
            </>
          )}
          {step === 'confirm' && (
            <>
              <PinBoxes value={confirmPin} onChange={(next) => { setConfirmPin(next); setError(null); }} label="Confirm new 6-digit transaction PIN" />
              <button
                type="button"
                disabled={busy || confirmPin.length !== 6}
                onClick={() => void save()}
                className="w-full h-12 rounded-full font-bold mt-8 disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                {busy && <Loader size={16} className="animate-spin" />}
                {busy ? 'Saving…' : hasPin ? 'Update PIN' : 'Set PIN'}
              </button>
              <button type="button" disabled={busy} onClick={() => { setError(null); setConfirmPin([]); setStep('new'); }} className="w-full mt-2 py-2 text-sm font-semibold disabled:opacity-50" style={{ color: 'var(--muted-foreground)' }}>Back</button>
            </>
          )}
        </div>
      )}
    </PinFullScreenShell>
  );
}
