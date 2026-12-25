import { getPendingPay, setPendingPay } from '../../../shared/utils/pendingPay';
import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ConviaLogo } from '../../../shared/components/ConviaLogo';
import type { Screen } from '../../../shared/data/mockData';
import { passwordStrength } from '../components/passwordStrength';
import { CredentialsStep } from '../components/CredentialsStep';
import { OtpStep } from '../components/OtpStep';
import { AuthSuccessView } from '../components/AuthSuccessView';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { useAuth } from '../../../shared/context/AuthContext';
import { ApiError } from '../../../shared/api/types';
import * as authApi from '../../../shared/api/auth';
import { PageTop } from '../../../shared/components/PageTop';
import { countryFromIso, type PhoneCountry } from '../components/phoneCountries';

// Native biometric login (`BiometricStep`) intentionally not imported here —
// see the comment at the top of `../components/BiometricStep.tsx` for why.
// On web, submitting login credentials goes straight to the success state.

interface AuthScreenProps {
  mode: 'login' | 'signup' | 'forgot-password';
  navigate: (s: Screen, param?: string) => void;
  goBack: () => void;
  switchTab: (s: Screen) => void;
}

type Step = 'credentials' | 'otp';

export function AuthScreen({ mode, navigate, goBack, switchTab }: AuthScreenProps) {

  /** After login/signup: resume payment deep link if present */
  const finishAuth = () => {
    const pending = getPendingPay();
    if (pending) {
      // Keep pending until PayScreen loads — avoids race with App auth effect → home
      setPendingPay(pending);
      navigate('pay', pending);
      return;
    }
    switchTab('home');
  };
  const { t } = useLanguage();
  const { login, register, setSession } = useAuth();
  const [signupMethod, setSignupMethod] = useState<'email' | 'phone'>('email');
  const [phoneNational, setPhoneNational] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>(() => countryFromIso('NG'));
  const [phoneE164, setPhoneE164] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [referralCode, setReferralCode] = useState(() => {
    try {
      const pathMatch = (window.location.pathname || '').match(/^\/ref\/([A-Za-z0-9_-]+)/i);
      const q = new URLSearchParams(window.location.search).get('ref');
      return (pathMatch?.[1] || q || localStorage.getItem('convia_ref') || '').trim();
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [emailStatus, setEmailStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<Step>('credentials');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const strength = useMemo(() => passwordStrength(password), [password]);


  useEffect(() => {
    if (mode !== 'signup' || signupMethod !== 'email') return;
    const e = email.trim().toLowerCase();
    if (!e) { setEmailStatus('idle'); return; }
    if (!e.includes('@') || e.length < 5) { setEmailStatus(e.includes('@') ? 'invalid' : 'idle'); return; }
    setEmailStatus('checking');
    const tmr = setTimeout(() => {
      void authApi
        .checkEmailAvailable(e)
        .then((r) => setEmailStatus(r.available ? 'available' : 'taken'))
        .catch(() => setEmailStatus('idle'));
    }, 450);
    return () => clearTimeout(tmr);
  }, [email, mode, signupMethod]);

  // Live username availability
  useEffect(() => {
    if (mode !== 'signup' || signupMethod !== 'email') return;
    const u = username.trim().toLowerCase();
    if (!u) {
      setUsernameStatus('idle');
      return;
    }
    if (!/^[a-z0-9_]{3,24}$/i.test(u)) {
      setUsernameStatus(u.length < 3 ? 'idle' : 'invalid');
      return;
    }
    setUsernameStatus('checking');
    const tmr = setTimeout(() => {
      void authApi
        .checkUsernameAvailable(u)
        .then((r) => setUsernameStatus(r.available ? 'available' : 'taken'))
        .catch(() => setUsernameStatus('idle'));
    }, 400);
    return () => clearTimeout(tmr);
  }, [username, mode, signupMethod]);


  const handleSubmit = async () => {
    setError('');

    if (mode === 'signup' && signupMethod === 'phone') {
      if (!/^\+[1-9]\d{7,14}$/.test(phoneE164)) {
        setError('Enter a valid phone number with its country code.');
        return;
      }
      if (!agreeTerms) {
        setError('Please accept the Terms of Service to continue.');
        return;
      }
      setLoading(true);
      try {
        await authApi.sendPhoneOtp(phoneE164);
        setStep('otp');
        setOtp(['', '', '', '', '', '']);
      } catch (err) {
        setError(err instanceof ApiError
          ? 'Phone verification is temporarily unavailable. Please try again later.'
          : 'Could not send the verification code. Check your connection and try again.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email || !email.includes('@')) { setError('Please enter a valid email address'); return; }
    if (mode !== 'forgot-password' && !password) { setError('Please enter your password'); return; }

    if (mode === 'signup') {
      if (!firstName.trim() || !lastName.trim()) {
        setError('Enter your first and last name');
        return;
      }
      if (password !== confirmPassword) { setError('Passwords do not match'); return; }
      if (strength.score < 3) { setError('Password is too weak. Use 8+ chars with upper/lower/numbers/symbols'); return; }
      if (!agreeTerms) { setError('Please accept the Terms of Service to continue'); return; }
      if (emailStatus === 'taken') { setError('This email is already registered. Sign in instead.'); return; }
      if (username.trim() && usernameStatus === 'taken') { setError('That username is taken — pick another'); return; }
      if (username.trim() && usernameStatus === 'invalid') { setError('Username must be 3–24 letters, numbers, or _'); return; }
      setLoading(true);
      try {
        await authApi.sendEmailOtp(email.trim().toLowerCase());
        setStep('otp');
        setOtp(['', '', '', '', '', '']);
      } catch (err) {
        if (err instanceof ApiError) {
          const code = String(err.code || err.body?.code || '').toLowerCase();
          if (code.includes('email_taken') || code.includes('already')) {
            setError('This email is already registered. Try signing in.');
          } else {
            setError('Email verification is temporarily unavailable. Your account has not been created. Please try again later.');
          }
        } else {
          setError('Could not send the verification code. Check your connection and try again.');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'forgot-password') {
      setLoading(true);
      try {
        await authApi.sendPasswordResetEmail(email);
        setSuccess(true);
        setTimeout(() => goBack(), 1500);
      } catch (err) {
        const msg = err instanceof ApiError ? (err.body.message || err.code) : 'Could not send reset email';
        setError(String(msg));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Live login
    setLoading(true);
    try {
      await login(email, password);
      setSuccess(true);
      setTimeout(() => finishAuth(), 300);
    } catch (err) {
      // Never reveal whether email or password was wrong; never surface infra messages
      if (err instanceof ApiError) {
        const code = String(err.code || err.body?.code || '').toLowerCase();
        const status = err.status;
        if (
          status === 401 ||
          status === 403 ||
          code.includes('invalid') ||
          code.includes('credential') ||
          code.includes('unauthorized') ||
          code.includes('not_found')
        ) {
          setError('Account or password is incorrect');
        } else if (status >= 500 || code.includes('internal')) {
          setError('Something went wrong. Please try again in a moment.');
        } else {
          setError('Account or password is incorrect');
        }
      } else {
        setError('Unable to sign in right now. Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const completeSignup = async () => {
    setLoading(true);
    setError('');
    try {
      if (referralCode.trim()) {
        try { localStorage.setItem('convia_ref', referralCode.trim()); } catch { /* ignore */ }
      }
      await register(
        email,
        password,
        {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          middleName: middleName.trim() || undefined,
        },
        username.trim() || undefined,
        referralCode.trim() || undefined,
      );
      setSuccess(true);
      setTimeout(() => finishAuth(), 300);
    } catch (err) {
      if (err instanceof ApiError) {
        const code = String(err.code || err.body?.code || '').toLowerCase();
        if (code.includes('username')) setError('That username is taken — pick another');
        else if (code.includes('email') || code.includes('already')) setError('This email is already registered. Try signing in.');
        else if (err.status >= 500) setError('Something went wrong. Please try again in a moment.');
        else setError('Could not create account. Please check your details and try again.');
      } else {
        setError('Unable to register right now. Check your connection and try again.');
      }
      setStep('credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (otp.some((d) => !d)) { setError('Please enter all 6 digits'); return; }
    setError('');
    setLoading(true);
    try {
      const code = otp.join('');
      if (signupMethod === 'phone') {
        const session = await authApi.verifyPhoneOtp(phoneE164, code);
        setSession(session);
        setSuccess(true);
        setTimeout(() => finishAuth(), 300);
      } else {
        await authApi.verifyEmailOtp(email.trim().toLowerCase(), code);
        await completeSignup();
      }
    } catch (err) {
      const msg = err instanceof ApiError ? (err.body.message || err.code) : 'Verification failed';
      setError(String(msg));
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    try {
      if (signupMethod === 'phone') await authApi.sendPhoneOtp(phoneE164);
      else await authApi.sendEmailOtp(email.trim().toLowerCase());
      setOtp(['', '', '', '', '', '']);
    } catch {
      setError('Could not resend code. Try again.');
    }
  };

  const titles = { login: t('auth.welcomeBack'), signup: t('auth.createAccount'), 'forgot-password': t('auth.resetPassword') };
  const subtitles = { login: t('auth.signInSubtitle'), signup: t('auth.signupSubtitle'), 'forgot-password': t('auth.resetSubtitle') };

  if (success) {
    return <AuthSuccessView mode={mode} />;
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto" style={{ background: 'var(--background)' }}>
      <PageTop />
      <div className="px-4 sm:px-6 flex-1 flex flex-col pb-8 min-w-0 w-full max-w-lg mx-auto">
        <div className="mb-8 flex flex-col items-center text-center">
          <div
            className="w-14 h-14 rounded-[18px] flex items-center justify-center mb-5"
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
            }}
          >
            <ConviaLogo size={28} color="var(--foreground)" />
          </div>
          <h1
            style={{
              color: 'var(--foreground)',
              fontWeight: 800,
              fontSize: 28,
              letterSpacing: '-0.04em',
              lineHeight: 1.15,
            }}
          >
            {titles[mode]}
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 14, marginTop: 8, lineHeight: 1.45, maxWidth: 280 }}>
            {subtitles[mode]}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 'credentials' && (
            <CredentialsStep
              mode={mode}
              signupMethod={signupMethod}
              setSignupMethod={setSignupMethod}
              phoneNational={phoneNational}
              setPhoneNational={setPhoneNational}
              phoneCountry={phoneCountry}
              setPhoneCountry={setPhoneCountry}
              onPhoneE164={setPhoneE164}
              email={email} setEmail={setEmail}
              firstName={firstName} setFirstName={setFirstName}
              middleName={middleName} setMiddleName={setMiddleName}
              lastName={lastName} setLastName={setLastName}
              username={username} setUsername={setUsername}
              usernameStatus={usernameStatus}
              emailStatus={emailStatus}
              referralCode={referralCode} setReferralCode={setReferralCode}
              password={password} setPassword={setPassword}
              confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword}
              showPassword={showPassword} setShowPassword={setShowPassword}
              agreeTerms={agreeTerms} setAgreeTerms={setAgreeTerms}
              strength={strength}
              loading={loading}
              error={error}
              onSubmit={handleSubmit}
              onForgotPassword={() => navigate('forgot-password')}
              onSignup={() => navigate('signup')}
              onOpenTerms={() => navigate('terms')}
              onOpenPrivacy={() => navigate('privacy')}
              onLogin={() => navigate('login')}
            />
          )}

          {step === 'otp' && (
            <OtpStep destination={signupMethod === 'phone' ? phoneE164 : email} channel={signupMethod} otp={otp} setOtp={setOtp} loading={loading} error={error} onSubmit={handleOtpSubmit} onResend={handleResendOtp} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
