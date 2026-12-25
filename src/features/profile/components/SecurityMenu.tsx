import {
  Shield, Bell, Lock, Smartphone, ChevronRight, Copy, Check,
} from 'lucide-react';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { ListSection } from '../../../shared/components/ListSection';
import { ListRow } from '../../../shared/components/ListRow';
import type { SecurityStep } from './types';
import { useEffect, useState } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import * as securityApi from '../../../shared/api/security';
import { useLanguage } from '../../../shared/context/LanguageContext';

interface SecurityMenuProps {
  goBack: () => void;
  onNavigate: (step: SecurityStep) => void;
}

export function SecurityMenu({
  goBack,
  onNavigate,
}: SecurityMenuProps) {
  const { t } = useLanguage();
  const { userId } = useAuth();
  const [antiPhishing, setAntiPhishing] = useState('');
  const [antiPhishingLoading, setAntiPhishingLoading] = useState(true);
  const [antiPhishingError, setAntiPhishingError] = useState(false);
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState<boolean | null>(null);
  const [mfaSecret, setMfaSecret] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaMessage, setMfaMessage] = useState('');

  const loadAntiPhishingCode = async () => {
    if (!userId) {
      setAntiPhishingLoading(false);
      setAntiPhishingError(true);
      return;
    }
    setAntiPhishingLoading(true);
    setAntiPhishingError(false);
    try {
      const result = await securityApi.getAntiPhishingCode(userId);
      setAntiPhishing(result.code);
    } catch {
      setAntiPhishingError(true);
    } finally {
      setAntiPhishingLoading(false);
    }
  };

  useEffect(() => {
    void loadAntiPhishingCode();
    securityApi.getMfaStatus().then((s) => setMfaEnabled(Boolean(s.enabled))).catch(() => setMfaEnabled(null));
    if (!userId) {
      setHasPin(null);
      return;
    }
    securityApi
      .getTransactionPinStatus(userId)
      .then((s) => setHasPin(Boolean(s.hasPin ?? s.isSet ?? s.set)))
      .catch(() => setHasPin(null));
  }, [userId]);


  const startMfaSetup = async () => {
    setMfaBusy(true);
    setMfaMessage('');
    try {
      const result = await securityApi.enrollMfa(userId!);
      setMfaSecret(result.secret);
      setMfaMessage('Add this secret to your authenticator app, then enter its current 6-digit code to confirm.');
    } catch {
      setMfaMessage('Could not start authenticator setup. Refresh the status and try again.');
    } finally {
      setMfaBusy(false);
    }
  };

  const confirmMfaSetup = async () => {
    if (!/^\\d{6}$/.test(mfaCode)) {
      setMfaMessage('Enter a valid 6-digit authenticator code.');
      return;
    }
    setMfaBusy(true);
    try {
      await securityApi.confirmMfa(userId!, mfaCode);
      setMfaEnabled(true);
      setMfaSecret('');
      setMfaCode('');
      setMfaMessage('Two-factor authentication is now enabled. You will need an authenticator code when signing in.');
    } catch {
      setMfaMessage('That code was not accepted. Check your authenticator app and try again.');
    } finally {
      setMfaBusy(false);
    }
  };

  const turnOffMfa = async () => {
    if (!/^\\d{6}$/.test(mfaCode)) {
      setMfaMessage('Enter a valid 6-digit authenticator code to turn MFA off.');
      return;
    }
    setMfaBusy(true);
    try {
      await securityApi.disableMfa(userId!, mfaCode);
      setMfaEnabled(false);
      setMfaCode('');
      setMfaMessage('Two-factor authentication has been disabled.');
    } catch {
      setMfaMessage('The code was not accepted. MFA remains enabled.');
    } finally {
      setMfaBusy(false);
    }
  };

  const copyCode = async () => {
    if (!antiPhishing) return;
    try {
      await navigator.clipboard.writeText(antiPhishing);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
      <ScreenHeader title={t('security.title')} subtitle="Password, PIN, devices" onBack={goBack} />

      <div className="flex-1 overflow-y-auto px-5">
        

        {antiPhishingLoading && (
          <p role="status" className="mb-3" style={{ color: 'var(--muted-foreground)', fontSize: 12 }}>Loading anti-phishing code…</p>
        )}
        {antiPhishingError && (
          <button type="button" onClick={() => void loadAntiPhishingCode()} disabled={antiPhishingLoading} className="w-full rounded-xl p-3 mb-3 text-left disabled:opacity-50" style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: 12 }}>
            Could not load your anti-phishing code. Tap to retry.
          </button>
        )}
        {antiPhishing ? (
          <button
            type="button"
            onClick={() => void copyCode()}
            className="w-full rounded-[18px] p-4 mb-4 text-left"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between mb-1">
              <p style={{ color: 'var(--muted-foreground)', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em' }}>
                ANTI-PHISHING
              </p>
              {copied ? <Check size={14} style={{ color: 'var(--positive)' }} /> : <Copy size={14} style={{ color: 'var(--muted-foreground)' }} />}
            </div>
            <p style={{ color: 'var(--foreground)', fontWeight: 700, fontSize: 20, letterSpacing: '0.12em', fontVariantNumeric: 'tabular-nums' }}>
              {antiPhishing}
            </p>
            <p style={{ color: 'var(--muted-foreground)', fontSize: 11, marginTop: 6 }}>
              Genuine Convia emails include this code. Copy to compare.
            </p>
          </button>
        ) : null}

        <ListSection title="ADDITIONAL PROTECTION">
          <div className="rounded-2xl p-4 mb-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p style={{ color: 'var(--foreground)', fontWeight: 700, fontSize: 14 }}>Authenticator two-factor authentication</p>
                <p style={{ color: 'var(--muted-foreground)', fontSize: 12, marginTop: 4 }}>
                  {mfaEnabled === true ? 'Enabled · required at every sign-in' : mfaEnabled === false ? 'Optional · add another layer of account protection' : 'Checking MFA status…'}
                </p>
              </div>
              <span className="text-[11px] font-semibold" style={{ color: mfaEnabled ? 'var(--positive)' : 'var(--muted-foreground)' }}>
                {mfaEnabled === true ? 'On' : mfaEnabled === false ? 'Off' : '—'}
              </span>
            </div>
            {mfaEnabled === false && !mfaSecret && (
              <button type="button" disabled={mfaBusy || mfaEnabled === null} onClick={() => void startMfaSetup()} className="mt-3 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50" style={{ background: 'var(--foreground)', color: 'var(--background)' }}>
                Set up authenticator
              </button>
            )}
            {mfaSecret && (
              <div className="mt-3">
                <p style={{ color: 'var(--muted-foreground)', fontSize: 12 }}>One-time setup secret — store it only in your authenticator app.</p>
                <p className="my-2 break-all font-mono text-sm select-all" style={{ color: 'var(--foreground)' }}>{mfaSecret}</p>
                <input value={mfaCode} onChange={(e) => setMfaCode(e.target.value.replace(/\\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" className="w-full rounded-xl px-3 py-3" style={{ background: 'var(--muted)', color: 'var(--foreground)', border: '1px solid var(--border)' }} />
                <button type="button" disabled={mfaBusy} onClick={() => void confirmMfaSetup()} className="mt-3 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50" style={{ background: 'var(--foreground)', color: 'var(--background)' }}>Confirm and enable</button>
              </div>
            )}
            {mfaEnabled === true && (
              <div className="mt-3">
                <input value={mfaCode} onChange={(e) => setMfaCode(e.target.value.replace(/\\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="Authenticator code to disable" className="w-full rounded-xl px-3 py-3" style={{ background: 'var(--muted)', color: 'var(--foreground)', border: '1px solid var(--border)' }} />
                <button type="button" disabled={mfaBusy} onClick={() => void turnOffMfa()} className="mt-3 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50" style={{ color: 'var(--destructive)', border: '1px solid var(--border)' }}>Turn off MFA</button>
              </div>
            )}
            {mfaMessage && <p role="status" className="mt-3 text-xs" style={{ color: 'var(--muted-foreground)' }}>{mfaMessage}</p>}
          </div>
          <ListRow
            icon={Smartphone}
            label="Biometric unlock"
            desc="Unavailable until secure device binding is implemented."
            trailing={<span className="text-[10px] font-semibold" style={{ color: 'var(--muted-foreground)' }}>Unavailable</span>}
          />
          <ListRow
            icon={Bell}
            label="Login and transaction alerts"
            desc="Event-specific alerts are not available yet. Manage delivery channels in Settings."
            trailing={<span className="text-[10px] font-semibold" style={{ color: 'var(--muted-foreground)' }}>Unavailable</span>}
          />
        </ListSection>

        <ListSection title="ACTIONS">
          <ListRow
            icon={Lock}
            label="Change password"
            desc="Login password"
            onClick={() => onNavigate('password')}
            trailing={<ChevronRight size={16} style={{ color: 'var(--muted-foreground)' }} />}
          />
          <ListRow
            icon={Lock}
            label={hasPin === true ? 'Change PIN' : hasPin === false ? 'Set transaction PIN' : 'Transaction PIN'}
            desc={hasPin === true ? '6-digit PIN for withdrawals' : hasPin === false ? 'Required before you send funds' : 'PIN status could not be verified. Open to retry safely.'}
            onClick={() => onNavigate('pin')}
            trailing={<ChevronRight size={16} style={{ color: 'var(--muted-foreground)' }} />}
          />
          <ListRow
            icon={Smartphone}
            label="Active sessions"
            desc="Devices signed in to this account"
            onClick={() => onNavigate('devices')}
            trailing={<ChevronRight size={16} style={{ color: 'var(--muted-foreground)' }} />}
          />
          <ListRow
            icon={Shield}
            label="Address whitelist"
            desc="Save withdrawal addresses; enforcement depends on account policy"
            onClick={() => onNavigate('whitelist')}
            trailing={<ChevronRight size={16} style={{ color: 'var(--muted-foreground)' }} />}
          />
        </ListSection>

        <div style={{ height: 32 }} />
      </div>
    </div>
  );
}
