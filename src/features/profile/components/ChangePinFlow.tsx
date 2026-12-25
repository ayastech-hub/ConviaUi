import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader } from 'lucide-react';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { useAuth } from '../../../shared/context/AuthContext';
import * as securityApi from '../../../shared/api/security';
import { ApiError } from '../../../shared/api/types';
import { FeatureAlert, mapApiCodeToReason } from '../../../shared/components/FeatureAlert';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { invalidatePinStatusCache, markPinConfigured } from '../../../shared/security/ensureTransactionPin';

type PinStep = 'current' | 'new' | 'confirm' | 'done';

interface ChangePinFlowProps {
  onBack: () => void;
}

export function ChangePinFlow({ onBack }: ChangePinFlowProps) {
  const { t } = useLanguage();
  const { userId } = useAuth();
  const [step, setStep] = useState<PinStep>('current');
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<{ code?: string; message?: string } | null>(null);

  const loadPinStatus = useCallback(async () => {
    if (!userId) {
      setHasPin(null);
      setError({ message: 'Sign in to manage your transaction PIN.' });
      setStatusLoading(false);
      return;
    }

    setStatusLoading(true);
    setError(null);
    try {
      const status = await securityApi.getTransactionPinStatus(userId);
      const configured = Boolean(status.hasPin ?? status.isSet ?? status.set);
      setHasPin(configured);
      setStep(configured ? 'current' : 'new');
    } catch (err) {
      setHasPin(null);
      if (err instanceof ApiError) {
        setError({ code: err.code, message: err.body.message || err.message });
      } else {
        setError({ message: 'Could not verify your existing PIN status. Try again.' });
      }
    } finally {
      setStatusLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadPinStatus();
  }, [loadPinStatus]);

  const submit = async () => {
    if (!userId || hasPin === null) return;
    if (hasPin && !/^\\d{6}$/.test(currentPin)) {
      setError({ message: 'Enter your current 6-digit PIN.' });
      return;
    }
    if (!/^\\d{6}$/.test(newPin)) {
      setError({ message: 'Your new PIN must contain exactly 6 digits.' });
      return;
    }
    if (newPin !== confirmPin) {
      setError({ message: 'The PINs do not match. Check and try again.' });
      setStep('confirm');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (hasPin) {
        await securityApi.changeTransactionPin(userId, { currentPin, newPin });
      } else {
        await securityApi.setTransactionPin(userId, newPin);
      }
      invalidatePinStatusCache();
      markPinConfigured(userId);
      setStep('done');
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ code: err.code, message: err.body.message || err.message });
      } else {
        setError({ message: 'Could not update your transaction PIN. Please try again.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const updatePin = (value: string, setter: (next: string) => void) => {
    setter(value.replace(/\\D/g, '').slice(0, 6));
    setError(null);
  };

  const renderPinInput = (label: string, value: string, setter: (next: string) => void, id: string) => (
    <label htmlFor={id} className="block mb-4">
      <span className="block mb-2" style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>{label}</span>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        maxLength={6}
        value={value}
        onChange={(event) => updatePin(event.target.value, setter)}
        className="w-full rounded-[14px] px-4 py-3.5 text-center"
        style={{
          background: 'var(--muted)',
          border: '1px solid var(--border)',
          color: 'var(--foreground)',
          fontSize: 22,
          letterSpacing: 8,
          fontWeight: 700,
        }}
      />
    </label>
  );

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
      <ScreenHeader title={t('security.pin') || 'Transaction PIN'} onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-8">
        {error && <FeatureAlert reason={mapApiCodeToReason(error.code)} message={error.message} detail={error.code} />}

        {statusLoading ? (
          <div className="flex justify-center py-16" role="status" aria-live="polite">
            <Loader className="animate-spin" style={{ color: 'var(--muted-foreground)' }} />
            <span className="sr-only">Checking transaction PIN status</span>
          </div>
        ) : hasPin === null ? (
          <div className="py-6">
            <p style={{ color: 'var(--muted-foreground)', fontSize: 13, lineHeight: 1.5 }}>
              Your PIN status could not be verified. For your security, PIN changes are unavailable until the status check succeeds.
            </p>
            <button
              type="button"
              onClick={() => void loadPinStatus()}
              className="w-full py-3.5 rounded-[16px] mt-5"
              style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', fontWeight: 700 }}
            >
              Retry
            </button>
          </div>
        ) : step === 'done' ? (
          <div className="flex flex-col items-center gap-4 mt-10">
            <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'var(--muted)' }}>
              <CheckCircle2 size={44} style={{ color: 'var(--positive)' }} />
            </div>
            <h3 style={{ color: 'var(--foreground)', fontWeight: 700 }}>Transaction PIN updated</h3>
            <p className="text-center" style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>
              Your new PIN is saved and can be used for protected actions.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="w-full py-3.5 rounded-[16px]"
              style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', fontWeight: 700 }}
            >
              Done
            </button>
          </div>
        ) : (
          <div>
            <p style={{ color: 'var(--muted-foreground)', fontSize: 13, marginBottom: 18, lineHeight: 1.5 }}>
              Your 6-digit transaction PIN protects withdrawals and other sensitive money actions. Never share it with anyone.
            </p>

            {hasPin && step === 'current' && (
              <>
                {renderPinInput('Current PIN', currentPin, setCurrentPin, 'current-pin')}
                <button
                  type="button"
                  disabled={currentPin.length !== 6}
                  onClick={() => { setError(null); setStep('new'); }}
                  className="w-full py-3.5 rounded-[16px]"
                  style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', fontWeight: 700, opacity: currentPin.length !== 6 ? 0.5 : 1 }}
                >
                  Continue
                </button>
              </>
            )}

            {step === 'new' && (
              <>
                {renderPinInput('New 6-digit PIN', newPin, setNewPin, 'new-pin')}
                <button
                  type="button"
                  disabled={newPin.length !== 6}
                  onClick={() => { setError(null); setStep('confirm'); }}
                  className="w-full py-3.5 rounded-[16px]"
                  style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', fontWeight: 700, opacity: newPin.length !== 6 ? 0.5 : 1 }}
                >
                  Continue
                </button>
              </>
            )}

            {step === 'confirm' && (
              <>
                {renderPinInput('Confirm new PIN', confirmPin, setConfirmPin, 'confirm-pin')}
                <button
                  type="button"
                  disabled={loading || confirmPin.length !== 6}
                  onClick={() => void submit()}
                  className="w-full py-3.5 rounded-[16px] flex items-center justify-center gap-2"
                  style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', fontWeight: 700, opacity: loading || confirmPin.length !== 6 ? 0.5 : 1 }}
                >
                  {loading ? <Loader size={18} className="animate-spin" /> : null}
                  {loading ? 'Saving…' : hasPin ? 'Update PIN' : 'Set PIN'}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => { setConfirmPin(''); setStep('new'); }}
                  className="w-full py-3 mt-2"
                  style={{ color: 'var(--muted-foreground)', fontWeight: 600 }}
                >
                  Back
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
