import { motion } from 'motion/react';
import { PhoneCountryField } from './PhoneCountryField';
import { Mail, Lock, Eye, EyeOff, Check, ArrowRight, Loader, AlertCircle, User } from 'lucide-react';
import type { PasswordStrength } from './passwordStrength';

interface CredentialsStepProps {
  mode: 'login' | 'signup' | 'forgot-password';
  signupMethod: 'email' | 'phone';
  setSignupMethod: (method: 'email' | 'phone') => void;
  phoneNational: string;
  setPhoneNational: (value: string) => void;
  phoneCountry: import('./phoneCountries').PhoneCountry;
  setPhoneCountry: (country: import('./phoneCountries').PhoneCountry) => void;
  onPhoneE164: (value: string) => void;
  email: string;
  setEmail: (v: string) => void;
  firstName?: string;
  setFirstName?: (v: string) => void;
  middleName?: string;
  setMiddleName?: (v: string) => void;
  lastName?: string;
  setLastName?: (v: string) => void;
  username?: string;
  setUsername?: (v: string) => void;
  usernameStatus?: 'idle' | 'checking' | 'available' | 'taken' | 'invalid';
  emailStatus?: 'idle' | 'checking' | 'available' | 'taken' | 'invalid';
  referralCode?: string;
  setReferralCode?: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
  agreeTerms: boolean;
  setAgreeTerms: (v: boolean) => void;
  strength: PasswordStrength;
  loading: boolean;
  error: string;
  onSubmit: () => void;
  onForgotPassword: () => void;
  onSignup: () => void;
  onLogin: () => void;
  onOpenTerms?: () => void;
  onOpenPrivacy?: () => void;
}

/** Email and phone signup entry with password fields only for email accounts. */
export function CredentialsStep({
  mode,
  signupMethod,
  setSignupMethod,
  phoneNational,
  setPhoneNational,
  phoneCountry,
  setPhoneCountry,
  onPhoneE164,
  email,
  setEmail,
  firstName = '',
  setFirstName,
  middleName = '',
  setMiddleName,
  lastName = '',
  setLastName,
  username = '',
  setUsername,
  usernameStatus = 'idle',
  emailStatus = 'idle',
  referralCode = '',
  setReferralCode,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
  agreeTerms,
  setAgreeTerms,
  strength,
  loading,
  error,
  onSubmit,
  onForgotPassword,
  onSignup,
  onLogin,
  onOpenTerms,
  onOpenPrivacy,
}: CredentialsStepProps) {
  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot-password';

  return (
    <motion.div
      key="credentials"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
      className="flex flex-col flex-1 min-w-0 w-full"
    >
      {isSignup && (
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl mb-3" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
          {(['email', 'phone'] as const).map((method) => {
            const selected = signupMethod === method;
            return (
              <button
                key={method}
                type="button"
                onClick={() => setSignupMethod(method)}
                className="h-10 rounded-xl text-[13px] font-semibold"
                style={{
                  background: selected ? 'var(--card)' : 'transparent',
                  color: selected ? 'var(--foreground)' : 'var(--muted-foreground)',
                  border: selected ? '1px solid var(--border)' : '1px solid transparent',
                }}
              >
                {method === 'email' ? 'Email' : 'Phone number'}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-3.5">
        {(!isSignup || signupMethod === 'email') && (
          <Field
            icon={<Mail size={17} style={{ color: 'var(--muted-foreground)' }} />}
            type="email"
            placeholder="Email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
          />
        )}

        {isSignup && signupMethod === 'email' && emailStatus !== 'idle' && (
          <p className="px-1 -mt-2" style={{ fontSize: 12, fontWeight: 600, color:
            emailStatus === 'available' ? 'var(--positive)' :
            emailStatus === 'checking' ? 'var(--muted-foreground)' :
            'var(--destructive)'
          }}>
            {emailStatus === 'checking' && 'Checking email…'}
            {emailStatus === 'available' && 'Email is available'}
            {emailStatus === 'taken' && 'Email is already registered — sign in'}
            {emailStatus === 'invalid' && 'Enter a valid email'}
          </p>
        )}

        {isSignup && signupMethod === 'email' && setFirstName && setLastName && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
            <Field
              icon={<User size={17} style={{ color: 'var(--muted-foreground)' }} />}
              type="text"
              placeholder="First name"
              value={firstName}
              onChange={setFirstName}
              autoComplete="given-name"
            />
            <Field
              icon={<User size={17} style={{ color: 'var(--muted-foreground)' }} />}
              type="text"
              placeholder="Last name"
              value={lastName}
              onChange={setLastName}
              autoComplete="family-name"
            />
          </div>
        )}
        {isSignup && signupMethod === 'email' && setMiddleName && (
          <Field
            icon={<User size={17} style={{ color: 'var(--muted-foreground)' }} />}
            type="text"
            placeholder="Middle name (optional)"
            value={middleName}
            onChange={setMiddleName}
            autoComplete="additional-name"
          />
        )}
        {isSignup && signupMethod === 'email' && setUsername && (
          <Field
            icon={<User size={17} style={{ color: 'var(--muted-foreground)' }} />}
            type="text"
            placeholder="Username"
            value={username}
            onChange={setUsername}
            autoComplete="username"
          />
        )}

        {isSignup && signupMethod === 'email' && setUsername && usernameStatus !== 'idle' && (
          <p className="px-1 -mt-2" style={{ fontSize: 12, fontWeight: 600, color:
            usernameStatus === 'available' ? 'var(--positive)' :
            usernameStatus === 'checking' ? 'var(--muted-foreground)' :
            'var(--destructive)'
          }}>
            {usernameStatus === 'checking' && 'Checking username…'}
            {usernameStatus === 'available' && 'Username is available'}
            {usernameStatus === 'taken' && 'Username is taken'}
            {usernameStatus === 'invalid' && 'Use 3–24 letters, numbers, or _'}
          </p>
        )}

        {isSignup && signupMethod === 'phone' && (
          <PhoneCountryField
            national={phoneNational}
            onNationalChange={setPhoneNational}
            country={phoneCountry}
            onCountryChange={setPhoneCountry}
            onE164Change={onPhoneE164}
          />
        )}

        {isSignup && signupMethod === 'phone' && (
          <p className="px-1 -mt-1" style={{ color: 'var(--muted-foreground)', fontSize: 12, lineHeight: 1.45 }}>
            We will text a one-time verification code. Phone-only profile setup and email linking are not available yet.
          </p>
        )}

        {!isForgot && (!isSignup || signupMethod === 'email') && (
          <Field
            icon={<Lock size={17} style={{ color: 'var(--muted-foreground)' }} />}
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={password}
            onChange={setPassword}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            trailing={
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="p-1">
                {showPassword ? (
                  <EyeOff size={16} style={{ color: 'var(--muted-foreground)' }} />
                ) : (
                  <Eye size={16} style={{ color: 'var(--muted-foreground)' }} />
                )}
              </button>
            }
          />
        )}

        {isSignup && signupMethod === 'email' && (
          <>
            <Field
              icon={<Lock size={17} style={{ color: 'var(--muted-foreground)' }} />}
              type={showPassword ? 'text' : 'password'}
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
            />
            <div className="px-1">
              <div className="flex gap-1 mb-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-1 flex-1 rounded-full"
                    style={{
                      background:
                        i < strength.score
                          ? strength.score <= 1
                            ? 'var(--destructive)'
                            : strength.score === 2
                              ? 'var(--warning)'
                              : 'var(--positive)'
                          : 'var(--muted)',
                    }}
                  />
                ))}
              </div>
              <p style={{ color: 'var(--muted-foreground)', fontSize: 11 }}>{strength.label}</p>
            </div>

          </>
        )}

        {isSignup && (
          <label className="flex items-start gap-2.5 px-1 cursor-pointer">
            <button
              type="button"
              onClick={() => setAgreeTerms(!agreeTerms)}
              className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{
                background: agreeTerms ? 'var(--primary)' : 'var(--muted)',
                border: agreeTerms ? 'none' : '1px solid var(--border)',
              }}
            >
              {agreeTerms && <Check size={12} style={{ color: 'var(--primary-foreground)' }} strokeWidth={3} />}
            </button>
            <span style={{ color: 'var(--muted-foreground)', fontSize: 12, lineHeight: 1.45 }}>
              I agree to the{' '}
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); onOpenTerms?.(); }}
                className="font-semibold underline-offset-2"
                style={{ color: 'var(--primary)', textDecoration: 'underline' }}
              >
                Terms of Service
              </button>
              {' '}and{' '}
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); onOpenPrivacy?.(); }}
                className="font-semibold underline-offset-2"
                style={{ color: 'var(--primary)', textDecoration: 'underline' }}
              >
                Privacy Policy
              </button>
            </span>
          </label>
        )}

        {mode === 'login' && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onForgotPassword}
              style={{ color: 'var(--primary)', fontSize: 13, fontWeight: 650 }}
            >
              Forgot password?
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          className="flex items-start gap-2 mt-4 px-3.5 py-3 rounded-2xl"
          style={{
            background: 'color-mix(in oklab, var(--destructive) 12%, var(--card))',
            border: '1px solid color-mix(in oklab, var(--destructive) 30%, var(--border))',
          }}
        >
          <AlertCircle size={16} style={{ color: 'var(--destructive)', marginTop: 1, flexShrink: 0 }} />
          <p style={{ color: 'var(--foreground)', fontSize: 13, lineHeight: 1.4 }}>{error}</p>
        </div>
      )}

      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        disabled={loading}
        onClick={onSubmit}
        className="w-full h-12 rounded-full mt-6 flex items-center justify-center gap-2"
        style={{
          background: 'var(--primary)',
          color: 'var(--primary-foreground)',
          fontWeight: 750,
          fontSize: 15,
          opacity: loading ? 0.7 : 1,
        }}
      >
        {loading ? (
          <Loader size={18} className="animate-spin" />
        ) : (
          <>
            {isForgot ? 'Send reset link' : isSignup && signupMethod === 'phone' ? 'Send verification code' : isSignup ? 'Create account' : 'Sign in'}
            <ArrowRight size={17} />
          </>
        )}
      </motion.button>

      <p className="text-center mt-6 mb-4" style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>
        {isForgot ? (
          <>
            Remember it?{' '}
            <button type="button" onClick={onLogin} style={{ color: 'var(--primary)', fontWeight: 700 }}>
              Sign in
            </button>
          </>
        ) : isSignup ? (
          <>
            Already have an account?{' '}
            <button type="button" onClick={onLogin} style={{ color: 'var(--primary)', fontWeight: 700 }}>
              Sign in
            </button>
          </>
        ) : (
          <>
            New to Convia?{' '}
            <button type="button" onClick={onSignup} style={{ color: 'var(--primary)', fontWeight: 700 }}>
              Create account
            </button>
          </>
        )}
      </p>
    </motion.div>
  );
}

function Field({
  icon,
  type,
  placeholder,
  value,
  onChange,
  trailing,
  autoComplete,
}: {
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  trailing?: React.ReactNode;
  autoComplete?: string;
}) {
  return (
    <div
      className="flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 h-12 rounded-2xl min-w-0 w-full"
      style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
    >
      <span className="shrink-0">{icon}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="flex-1 min-w-0 bg-transparent outline-none"
        style={{ color: 'var(--foreground)', fontSize: 15, fontWeight: 500 }}
      />
      {trailing}
    </div>
  );
}
