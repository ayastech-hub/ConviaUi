import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, ArrowRight, BadgeCheck, Check, Clock3, FileCheck2, Fingerprint, Loader, ShieldCheck, Upload, UserRound } from 'lucide-react';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { CameraCapture } from '../../../shared/components/CameraCapture';
import { useKycStatus } from '../../../shared/hooks/useKycStatus';
import { useMyProfile } from '../../../shared/hooks/useMyProfile';
import { useSupportedCountries } from '../../../shared/hooks/useSupportedCountries';
import { COUNTRIES, type Country } from '../components/kyc/types';

type NigerianId = 'nin' | 'bvn';
type InternationalId = 'passport' | 'national_id' | 'drivers_license';
type LocalFile = { name: string; type: string; size: number; dataUrl: string };
type TierLimits = { currency?: string; items?: Array<{ key?: string; label: string; value: string | number; currency?: string; period?: string }> };

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block mb-4">
      <span className="block mb-2 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{label}</span>
      {children}
      {hint && <span className="block mt-1.5 text-[11px]" style={{ color: 'var(--muted-foreground)' }}>{hint}</span>}
    </label>
  );
}

const inputClass = "w-full h-12 rounded-xl px-3.5 outline-none text-sm";
const inputStyle = { background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' };

function FilePicker({ label, description, file, onChange }: {
  label: string;
  description: string;
  file: LocalFile | null;
  onChange: (file: LocalFile | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const readFile = (selected?: File) => {
    if (!selected) return;
    if (selected.size > 10 * 1024 * 1024) {
      setError('File must be 10MB or smaller.');
      return;
    }
    if (!selected.type.startsWith('image/') && selected.type !== 'application/pdf') {
      setError('Choose a JPG, PNG or PDF file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ name: selected.name, type: selected.type, size: selected.size, dataUrl: reader.result });
        setError('');
      }
    };
    reader.onerror = () => setError('Could not read this file. Try another one.');
    reader.readAsDataURL(selected);
  };
  return (
    <div className="mb-4">
      <p className="text-xs font-semibold mb-2" style={{ color: 'var(--muted-foreground)' }}>{label}</p>
      <button type="button" onClick={() => inputRef.current?.click()} className="w-full rounded-2xl p-4 flex items-center gap-3 text-left" style={{ background: 'var(--muted)', border: '1px dashed var(--border)' }}>
        <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--card)' }}><Upload size={18} /></span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold truncate" style={{ color: 'var(--foreground)' }}>{file?.name || 'Choose a file'}</span>
          <span className="block text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · selected` : description}</span>
        </span>
        {file && <Check size={18} style={{ color: 'var(--positive)' }} />}
      </button>
      <input ref={inputRef} type="file" accept="image/*,.pdf,application/pdf" className="hidden" onChange={(event) => { readFile(event.target.files?.[0]); event.target.value = ''; }} />
      {file && <button type="button" onClick={() => onChange(null)} className="mt-2 text-xs font-semibold" style={{ color: 'var(--destructive)' }}>Remove file</button>}
      {error && <p role="alert" className="mt-2 text-xs" style={{ color: 'var(--destructive)' }}>{error}</p>}
    </div>
  );
}

function TierCard({ tier, active, title, subtitle, limits, onClick, locked }: {
  tier: 'basic' | 'top'; active: boolean; title: string; subtitle: string;
  limits?: TierLimits; onClick?: () => void; locked?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={locked || !onClick} className="w-full rounded-2xl p-4 text-left disabled:cursor-default" style={{ background: active ? 'var(--muted)' : 'var(--card)', border: active ? '1.5px solid var(--foreground)' : '1px solid var(--border)' }}>
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--background)' }}>{tier === 'basic' ? <ShieldCheck size={19} /> : <BadgeCheck size={19} />}</span>
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-2">
            <span className="font-bold text-sm" style={{ color: 'var(--foreground)' }}>{title}</span>
            {active && <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--positive)' }}>Selected</span>}
            {locked && <span className="text-[10px] font-semibold" style={{ color: 'var(--muted-foreground)' }}>Completed</span>}
          </span>
          <span className="block text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>{subtitle}</span>
        </span>
        {active && <Check size={18} />}
      </div>
      <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
        <p className="text-[10px] font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--muted-foreground)' }}>Account limits</p>
        {limits && Object.keys(limits).length ? (
          <div className="grid grid-cols-2 gap-2">
            {limits.currency && <p className="col-span-2 text-[10px]" style={{ color: 'var(--muted-foreground)' }}>Currency: {limits.currency}</p>}
            {(limits.items || []).map((item, index) => (
              <div key={item.key || `${item.label}-${index}`}>
                <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>{item.label}</p>
                <p className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{String(item.value)}{item.currency ? ` ${item.currency}` : ''}{item.period ? ` / ${item.period}` : ''}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Limits will be shown here when supplied by Convia.</p>
        )}
      </div>
    </button>
  );
}

export function KYCScreen({ goBack }: { goBack: () => void }) {
  const { kyc, loading, isPending, isApproved, isRejected } = useKycStatus();
  const { profile } = useMyProfile();
  const { countries } = useSupportedCountries();
  const [country, setCountry] = useState<Country | null>(null);
  const [idType, setIdType] = useState<NigerianId>('nin');
  const [internationalId, setInternationalId] = useState<InternationalId>('passport');
  const [identityNumber, setIdentityNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [identityFile, setIdentityFile] = useState<LocalFile | null>(null);
  const [addressFile, setAddressFile] = useState<LocalFile | null>(null);
  const [selfie, setSelfie] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [notice, setNotice] = useState('');
  const [nigeriaStep, setNigeriaStep] = useState<'identity' | 'face' | 'review'>('identity');

  const countryOptions = useMemo(() => {
    const live = countries.map((item) => ({ code: item.code.toUpperCase(), name: item.name || item.code }));
    return live.length ? live : COUNTRIES;
  }, [countries]);

  useEffect(() => {
    if (!country && (profile?.country || kyc?.countryCode)) {
      const code = String(profile?.country || kyc?.countryCode).toUpperCase();
      setCountry(countryOptions.find((item) => item.code === code) || { code, name: code });
    }
  }, [country, countryOptions, profile?.country, kyc?.countryCode]);

  const isNigeria = country?.code === 'NG';
  const currentTier = Number(kyc?.currentTier ?? kyc?.tier ?? 0);
  const targetTier: 'basic' | 'top' = isApproved && currentTier >= 1 ? 'top' : 'basic';
  const verifiedIdentityType = String(kyc?.identity?.verifiedType || kyc?.identityType || '').toLowerCase();
  const requiredUpgradeId: NigerianId | null = verifiedIdentityType === 'nin' ? 'bvn' : verifiedIdentityType === 'bvn' ? 'nin' : null;
  const rawLimits = kyc?.limitsByTier as Record<string, TierLimits> | undefined;
  const basicLimits = rawLimits?.basic;
  const topLimits = rawLimits?.top;
  const limitsLoaded = Boolean(basicLimits?.items?.length && topLimits?.items?.length);
  const internationalTopRequirements = kyc?.requirements?.top;
  const supportedInternationalRequirementKeys = ['identity_document', 'proof_of_address', 'selfie', 'legal_name', 'date_of_birth'];
  const internationalTopReady = Boolean(
    Array.isArray(internationalTopRequirements) &&
    internationalTopRequirements.length > 0 &&
    internationalTopRequirements.every((item) =>
      item.required === false || Boolean(item.key && supportedInternationalRequirementKeys.includes(item.key)),
    ),
  );

  const chooseCountry = (code: string) => {
    const selected = countryOptions.find((item) => item.code === code);
    setCountry(selected || null);
    setIdType('nin');
    setIdentityNumber('');
    setFullName('');
    setDob('');
    setIdentityFile(null);
    setAddressFile(null);
    setSelfie(null);
    setNigeriaStep('identity');
    setNotice('');
  };

  const handleFaceCapture = (dataUrl: string) => {
    setSelfie(dataUrl);
    setShowCamera(false);
  };

  const isUpgradeNigerian = isNigeria && targetTier === 'top';
  const isInternationalUpgrade = Boolean(country && !isNigeria && targetTier === 'top');
  const isTopApproved = isApproved && currentTier >= 2;
  const canNigeriaIdentityContinue = Boolean(
    isNigeria &&
    fullName.trim() &&
    dob &&
    /^\d{11}$/.test(identityNumber) &&
    (!isUpgradeNigerian || (requiredUpgradeId && idType === requiredUpgradeId)),
  );
  const canInternationalContinue = Boolean(
    country && !isNigeria && fullName.trim() && dob && selfie && identityFile && addressFile &&
    (!isInternationalUpgrade || internationalTopReady),
  );

  useEffect(() => {
    if (isUpgradeNigerian && requiredUpgradeId && idType !== requiredUpgradeId) {
      setIdType(requiredUpgradeId);
      setIdentityNumber('');
    }
  }, [isUpgradeNigerian, requiredUpgradeId]);

  const requestVerification = () => {
    setNotice('Your details are ready for the new KYC workflow. Submission is disabled until the backend provides the tier-aware identity verification and limits endpoints.');
  };

  if (loading) {
    return <div className="h-full flex items-center justify-center" style={{ background: 'var(--background)' }}><Loader className="animate-spin" style={{ color: 'var(--muted-foreground)' }} /></div>;
  }

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
      <ScreenHeader title="Identity verification" subtitle="Basic and Top verification tiers" onBack={goBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-10">
        <div className="rounded-2xl p-4 mb-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-2"><ShieldCheck size={18} /><p className="font-bold text-sm" style={{ color: 'var(--foreground)' }}>Your verification level</p></div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
            Complete Basic verification first. Upgrade to Top when you need higher account limits. Your available limits are controlled by Convia and must be returned by the backend.
          </p>
          {isPending && <p className="mt-3 text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--warning)' }}><Clock3 size={14} /> Your verification is being reviewed.</p>}
          {isApproved && <p className="mt-3 text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--positive)' }}><BadgeCheck size={14} /> Your current verification is approved.</p>}
          {isRejected && <p className="mt-3 text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--destructive)' }}><AlertCircle size={14} /> Your previous verification was not approved. Review your details before resubmitting.</p>}
        </div>

        <div className="grid grid-cols-1 gap-3 mb-5">
          <TierCard tier="basic" title="Basic tier" subtitle="Identity details and face verification." active={targetTier === 'basic'} locked={isApproved && currentTier >= 1} limits={basicLimits} />
          <TierCard tier="top" title="Top tier" subtitle="Additional verification for higher limits." active={targetTier === 'top'} locked={isApproved && currentTier >= 2} limits={topLimits} />
        </div>

        {!limitsLoaded && (
          <div className="rounded-xl p-3 mb-5 flex items-start gap-2" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
            <AlertCircle size={16} style={{ color: 'var(--muted-foreground)', flexShrink: 0, marginTop: 1 }} />
            <p className="text-xs leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>The current KYC response does not yet provide both tier limits. No limits are estimated or displayed as real values.</p>
          </div>
        )}

        {isTopApproved ? (
          <div className="rounded-2xl p-4 mb-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2 mb-2"><BadgeCheck size={20} style={{ color: 'var(--positive)' }} /><h2 className="font-bold text-base" style={{ color: 'var(--foreground)' }}>Top tier approved</h2></div>
            <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Your account is currently approved at the highest available verification tier.</p>
          </div>
        ) : (
        <div className="rounded-2xl p-4 mb-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <h2 className="font-bold text-base mb-1" style={{ color: 'var(--foreground)' }}>{targetTier === 'basic' ? 'Start Basic verification' : 'Upgrade to Top tier'}</h2>
          <p className="text-xs mb-4" style={{ color: 'var(--muted-foreground)' }}>Choose your country to see the correct verification requirements.</p>
          <Field label="Country of residence">
            <select className={inputClass} style={inputStyle} value={country?.code || ''} onChange={(event) => chooseCountry(event.target.value)}>
              <option value="">Select country</option>
              {countryOptions.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </Field>

          {isNigeria && (
            <div className="rounded-2xl p-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="rounded-xl p-3 mb-4" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-2 mb-1"><Fingerprint size={17} /><p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>Nigeria identity verification</p></div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>
                  {isUpgradeNigerian
                    ? 'To upgrade to Top tier, verify the other identity number that was not used for Basic tier.'
                    : 'For Basic tier, choose either your NIN or BVN. You will need the other one when upgrading to Top tier.'}
                </p>
              </div>

              <div className="flex items-center gap-2 mb-5">
                {(['identity', 'face', 'review'] as const).map((step, index) => {
                  const active = nigeriaStep === step;
                  const complete = ['identity', 'face', 'review'].indexOf(nigeriaStep) > index;
                  return (
                    <div key={step} className="flex-1 flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: active || complete ? 'var(--foreground)' : 'var(--muted)', color: active || complete ? 'var(--background)' : 'var(--muted-foreground)' }}>{complete ? <Check size={14} /> : index + 1}</span>
                      <span className="text-[10px] font-semibold capitalize" style={{ color: active ? 'var(--foreground)' : 'var(--muted-foreground)' }}>{step === 'identity' ? 'Identity' : step === 'face' ? 'Face check' : 'Review'}</span>
                    </div>
                  );
                })}
              </div>

              {nigeriaStep === 'identity' && (
                <>
                  {isUpgradeNigerian && !requiredUpgradeId && (
                    <div className="rounded-xl p-3 mb-4" style={{ border: '1px solid var(--warning)', background: 'var(--muted)' }}>
                      <p className="text-xs" style={{ color: 'var(--foreground)' }}>Your existing verification record does not identify whether NIN or BVN was used. The backend must return the verified identity type before the Top-tier requirement can be determined.</p>
                    </div>
                  )}
                  <p className="text-xs font-semibold mb-2" style={{ color: 'var(--muted-foreground)' }}>Choose identity type</p>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {(['nin', 'bvn'] as const).map((type) => {
                      const disabled = isUpgradeNigerian && (!requiredUpgradeId || type !== requiredUpgradeId);
                      const selected = idType === type;
                      return (
                        <button key={type} type="button" disabled={disabled} onClick={() => { setIdType(type); setIdentityNumber(''); }} className="h-12 rounded-xl text-sm font-semibold disabled:opacity-40" style={{ background: selected ? 'var(--foreground)' : 'var(--muted)', color: selected ? 'var(--background)' : 'var(--foreground)', border: '1px solid var(--border)' }}>
                          {type.toUpperCase()}{isUpgradeNigerian && type === requiredUpgradeId ? ' · Required' : ''}
                        </button>
                      );
                    })}
                  </div>
                  <Field label={`${idType.toUpperCase()} number`} hint="Enter the 11-digit number registered to you.">
                    <input className={inputClass} style={inputStyle} inputMode="numeric" autoComplete="off" maxLength={11} value={identityNumber} onChange={(event) => setIdentityNumber(event.target.value.replace(/\D/g, '').slice(0, 11))} placeholder="11-digit number" />
                  </Field>
                  <Field label="Full legal name" hint="Use the name registered with your NIN or BVN.">
                    <input className={inputClass} style={inputStyle} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Full name" />
                  </Field>
                  <Field label="Date of birth">
                    <input className={inputClass} style={inputStyle} type="date" value={dob} onChange={(event) => setDob(event.target.value)} />
                  </Field>
                  <button type="button" disabled={!canNigeriaIdentityContinue || isPending} onClick={() => { setNotice(''); setNigeriaStep('face'); }} className="w-full h-12 rounded-full font-bold flex items-center justify-center gap-2 disabled:opacity-40" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>
                    Continue to face verification <ArrowRight size={16} />
                  </button>
                </>
              )}

              {nigeriaStep === 'face' && (
                <>
                  <div className="rounded-xl p-3 mb-4" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-2 mb-1"><UserRound size={17} /><p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>Face verification</p></div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>Capture a clear live selfie. The backend integration must perform liveness and identity matching before verification can be approved.</p>
                    {selfie ? (
                      <div className="mt-3 flex items-center gap-3">
                        <img src={selfie} alt="Selfie preview" className="w-16 h-16 rounded-full object-cover" />
                        <span className="text-xs font-semibold" style={{ color: 'var(--positive)' }}>Selfie captured</span>
                        <button type="button" className="ml-auto text-xs font-semibold" style={{ color: 'var(--foreground)' }} onClick={() => setShowCamera(true)}>Retake</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setShowCamera(true)} className="w-full h-11 rounded-xl mt-3 flex items-center justify-center gap-2 text-sm font-semibold" style={{ background: 'var(--foreground)', color: 'var(--background)' }}><UserRound size={16} /> Capture selfie</button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setNigeriaStep('identity')} className="h-12 flex-1 rounded-full font-semibold" style={{ background: 'var(--muted)', color: 'var(--foreground)' }}>Back</button>
                    <button type="button" disabled={!selfie || isPending} onClick={() => { setNotice(''); setNigeriaStep('review'); }} className="h-12 flex-1 rounded-full font-bold disabled:opacity-40" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>Review details</button>
                  </div>
                </>
              )}

              {nigeriaStep === 'review' && (
                <>
                  <div className="rounded-xl p-4 mb-4" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                    <p className="text-xs font-bold mb-3" style={{ color: 'var(--foreground)' }}>Review your details</p>
                    <div className="flex justify-between gap-3 py-2"><span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Identity type</span><span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{idType.toUpperCase()}</span></div>
                    <div className="flex justify-between gap-3 py-2"><span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Identity number</span><span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>•••••••{identityNumber.slice(-4)}</span></div>
                    <div className="flex justify-between gap-3 py-2"><span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Full legal name</span><span className="text-xs font-semibold text-right" style={{ color: 'var(--foreground)' }}>{fullName}</span></div>
                    <div className="flex justify-between gap-3 py-2"><span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Date of birth</span><span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{dob}</span></div>
                    <div className="flex justify-between gap-3 py-2"><span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Face verification</span><span className="text-xs font-semibold" style={{ color: 'var(--positive)' }}>Selfie captured</span></div>
                    {isUpgradeNigerian && <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--primary)' }}>Top tier requires your {requiredUpgradeId?.toUpperCase()}.</p>}
                  </div>
                  {notice && <div role="status" className="rounded-xl p-3 mb-3 text-xs leading-relaxed" style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>{notice}</div>}
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setNigeriaStep('face')} className="h-12 flex-1 rounded-full font-semibold" style={{ background: 'var(--muted)', color: 'var(--foreground)' }}>Back</button>
                    <button type="button" disabled={!canNigeriaIdentityContinue || !selfie || isPending} onClick={requestVerification} className="h-12 flex-1 rounded-full font-bold disabled:opacity-40" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>Review requirements</button>
                  </div>
                  <p className="text-[11px] text-center mt-3 leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>Backend integration is pending. This screen does not transmit or submit your identity number, date of birth, or selfie yet.</p>
                </>
              )}
            </div>
          )}

          {!isNigeria && country && (
            <>
              <div className="rounded-xl p-3 mb-4" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-2 mb-1"><FileCheck2 size={17} /><p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>International verification</p></div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>Upload a valid government-issued identity document and proof of your current residential address.</p>
              </div>
              <Field label="Identity document type">
                <select className={inputClass} style={inputStyle} value={internationalId} onChange={(event) => setInternationalId(event.target.value as InternationalId)}>
                  <option value="passport">Passport</option>
                  <option value="national_id">National identity card</option>
                  <option value="drivers_license">Driver's licence</option>
                </select>
              </Field>
              <FilePicker label="Government-issued identity document" description="Passport, national ID or driver's licence · JPG, PNG or PDF" file={identityFile} onChange={setIdentityFile} />
              <FilePicker label="Proof of address" description="Recent bank statement, utility bill or official address document" file={addressFile} onChange={setAddressFile} />
              <Field label="Full legal name" hint="Use the name on your identity record.">
                <input className={inputClass} style={inputStyle} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Full name" />
              </Field>
              <Field label="Date of birth">
                <input className={inputClass} style={inputStyle} type="date" value={dob} onChange={(event) => setDob(event.target.value)} />
              </Field>
              <div className="rounded-xl p-3 mb-4" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-2 mb-1"><UserRound size={17} /><p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>Live selfie capture</p></div>
                <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Capture a selfie. The backend will perform identity matching and liveness checks after integration.</p>
                {selfie ? (
                  <div className="mt-3 flex items-center gap-3">
                    <img src={selfie} alt="Selfie preview" className="w-16 h-16 rounded-full object-cover" />
                    <span className="text-xs font-semibold" style={{ color: 'var(--positive)' }}>Selfie captured</span>
                    <button type="button" className="ml-auto text-xs font-semibold" style={{ color: 'var(--foreground)' }} onClick={() => setShowCamera(true)}>Retake</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setShowCamera(true)} className="w-full h-11 rounded-xl mt-3 flex items-center justify-center gap-2 text-sm font-semibold" style={{ background: 'var(--foreground)', color: 'var(--background)' }}><UserRound size={16} /> Capture selfie</button>
                )}
              </div>
              {isInternationalUpgrade && !internationalTopReady && <div className="rounded-xl p-3 mb-3 text-xs leading-relaxed" style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>Top-tier requirements must include supported document/verification keys before this UI can safely prepare an upgrade. Unsupported or missing requirements keep the upgrade unavailable.</div>}
              {isInternationalUpgrade && internationalTopReady && (
                <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                  <p className="text-xs font-semibold mb-2" style={{ color: 'var(--foreground)' }}>Backend-required Top-tier items</p>
                  <ul className="space-y-1">
                    {internationalTopRequirements?.map((item, index) => <li key={item.key || `${item.label}-${index}`} className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{item.label}{item.required === false ? ' (optional)' : ''}</li>)}
                  </ul>
                </div>
              )}
              {notice && <div role="status" className="rounded-xl p-3 mb-3 text-xs leading-relaxed" style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>{notice}</div>}
              <button type="button" disabled={!canInternationalContinue || isPending} onClick={requestVerification} className="w-full h-12 rounded-full font-bold flex items-center justify-center gap-2 disabled:opacity-40" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>
                {isPending ? 'Verification in review' : 'Review requirements'} <ArrowRight size={16} />
              </button>
              <p className="text-[11px] text-center mt-3 leading-relaxed" style={{ color: 'var(--muted-foreground)' }}>Backend integration is pending. This screen does not transmit or submit identity documents or personal identity numbers yet.</p>
            </>
          )}
        </div>
        )}
      </div>

      {showCamera && <CameraCapture onCapture={handleFaceCapture} onClose={() => setShowCamera(false)} title="Live selfie capture" subtitle="Center your face in the frame" guideShape="oval" facingMode="user" />}
    </div>
  );
}
