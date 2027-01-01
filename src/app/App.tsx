import { FeatureGated } from '../shared/components/FeatureGated';
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';

import type { Screen } from '../shared/data/mockData';
import { BottomNav } from '../shared/components/BottomNav';
import { LAYOUT } from '../shared/layout/spacing';
import { useNavigation } from './navigation';
import { hasSeenOnboarding, markOnboardingSeen } from '../shared/utils/firstVisit';
import { usePrefetchAppData } from '../shared/hooks/usePrefetchAppData';
import { prefetchForScreen } from '../shared/query/prefetchAppData';
import { useAuth } from '../shared/context/AuthContext';
import { trackRecentUse } from '../shared/utils/recentlyUsed';
import { setupNotificationNavigation } from '../shared/native/notificationNavigation';

import { OnboardingScreen } from '../features/onboarding/screens/OnboardingScreen';
import { AuthScreen } from '../features/auth/screens/AuthScreen';
import { HomeScreen } from '../features/home/screens/HomeScreen';
import { RatesScreen } from '../features/rates/screens/RatesScreen';
import { ExploreScreen } from '../features/explore/screens/ExploreScreen';

import { RequestMoneyScreen } from '../features/wallet/screens/RequestMoneyScreen';
import { ScanScreen } from '../features/wallet/screens/ScanScreen';
import { SwapScreen } from '../features/wallet/screens/SwapScreen';
import { CashScreen } from '../features/wallet/screens/CashScreen';
// OFFRAMP DISABLED
// import { OffRampScreen } from '../features/wallet/screens/OffRampScreen';
import { OnRampScreen } from '../features/wallet/screens/OnRampScreen';
import { DepositScreen } from '../features/wallet/screens/DepositScreen';
import { WithdrawScreen } from '../features/wallet/screens/WithdrawScreen';
import { HistoryScreen } from '../features/wallet/screens/HistoryScreen';

import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { EditProfileScreen } from '../features/profile/screens/EditProfileScreen';
import { SettingsScreen } from '../features/profile/screens/SettingsScreen';
import { LimitsScreen } from '../features/profile/screens/LimitsScreen';
import { AccountSecurityScreen } from '../features/profile/screens/AccountSecurityScreen';
import { ResetPasswordScreen } from '../features/auth/screens/ResetPasswordScreen';
import { SecurityScreen } from '../features/profile/screens/SecurityScreen';
import { KYCScreen } from '../features/profile/screens/KYCScreen'
import { AccountSetupScreen } from '../features/profile/screens/AccountSetupScreen';

import { HelpCenterScreen } from '../features/support/screens/HelpCenterScreen';
import { LegalDocumentScreen } from '../features/support/screens/LegalDocumentScreen';
import { AboutScreen } from '../features/support/screens/AboutScreen';
import { SupportCenterScreen } from '../features/support/screens/SupportCenterScreen';

import { NotificationsScreen } from '../features/notifications/screens/NotificationsScreen';
import { RewardsScreen } from '../features/rewards/screens/RewardsScreen';
import { ServicesScreen } from '../features/services/screens/ServicesScreen';
import { PayHubScreen } from '../features/pay/screens/PayHubScreen';
import { TokenDetailScreen } from '../features/wallet/screens/TokenDetailScreen';
import { GiveawayScreen } from '../features/gifts/screens/GiveawayScreen';
import { RequestLinkScreen } from '../features/requestLink/screens/RequestLinkScreen';
import { PayScreen } from '../features/requestLink/screens/PayScreen';
import { getPendingPay, setPendingPay, clearPendingPay } from '../shared/utils/pendingPay';
import { fetchPlatformStatus } from '../shared/api/platform';

const MAIN_TABS: Screen[] = ['home'];

/** Screens that keep the floating bottom nav (static dock, not only home). */
const NAV_VISIBLE: Screen[] = [
  'home',
  'explore',
  'swap',
  'rewards',
  'notifications',
  'settings',
  'pay-hub',
];

/**
 * Maintenance check runs in the background after first paint.
 * App always loads immediately; if maintenance is on, we swap to the block screen.
 */
function MaintenanceGate({ children }: { children: import('react').ReactNode }) {
  const [status, setStatus] = useState<'checking' | 'available' | 'maintenance' | 'unavailable'>('checking');
  const [message, setMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const checkStatus = useCallback(async () => {
    setChecking(true);
    try {
      const result = await fetchPlatformStatus();
      setMessage(result.message || null);
      setStatus(result.maintenance ? 'maintenance' : 'available');
    } catch {
      setMessage('We could not verify platform availability. Please check again before continuing.');
      setStatus('unavailable');
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkStatus();
    const intervalId = window.setInterval(() => void checkStatus(), 60_000);
    return () => window.clearInterval(intervalId);
  }, [checkStatus]);

  if (status === 'available') return <>{children}</>;

  const title = status === 'maintenance' ? 'Under maintenance' : status === 'checking' ? 'Checking service availability' : 'Service status unavailable';
  const description = message || (status === 'maintenance'
    ? 'We are performing scheduled maintenance. Please try again shortly.'
    : 'Convia checks platform availability before opening account features.');

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center px-8 text-center"
      style={{ background: 'var(--background)', minHeight: '100dvh' }}
      role={status === 'unavailable' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <div
        className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl"
        style={{
          background: 'color-mix(in oklab, var(--warning, #f59e0b) 16%, var(--card))',
          border: '1px solid color-mix(in oklab, var(--warning, #f59e0b) 35%, var(--border))',
        }}
      >
        <span style={{ fontSize: 28 }} aria-hidden>⏳</span>
      </div>
      <p style={{ color: 'var(--foreground)', fontWeight: 800, fontSize: 22, letterSpacing: -0.3 }}>
        {title}
      </p>
      <p className="mt-3 max-w-sm" style={{ color: 'var(--muted-foreground)', fontSize: 14.5, lineHeight: 1.55 }}>
        {description}
      </p>
      {status !== 'checking' && (
        <button
          type="button"
          onClick={() => void checkStatus()}
          disabled={checking}
          className="mt-8 w-full max-w-xs rounded-full disabled:opacity-60"
          style={{ height: 48, background: 'var(--primary)', color: 'var(--primary-foreground)', fontWeight: 700 }}
        >
          {checking ? 'Checking…' : 'Check again'}
        </button>
      )}
      {status === 'maintenance' && (
        <p className="mt-5" style={{ color: 'var(--muted-foreground)', fontSize: 12 }}>
          This page checks automatically when service returns.
        </p>
      )}
    </div>
  );
}

const springTransition = { type: 'spring' as const, damping: 28, stiffness: 320 };

const slideUp = {
  initial: { y: '100%', opacity: 0 },
  animate: { y: 0, opacity: 1 },
  exit: { y: '100%', opacity: 0 },
  transition: springTransition,
};

const slideRight = {
  initial: { x: '100%', opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: '100%', opacity: 0 },
  transition: springTransition,
};

const fadeIn = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.98 },
  transition: { duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] as const },
};


function initialScreen(): import('../shared/data/mockData').Screen {
  if (!hasSeenOnboarding()) return 'onboarding';
  try {
    const raw = localStorage.getItem('convia.session');
    if (raw) return 'home';
  } catch { /* ignore */ }
  return 'login';
}

export default function App() {
  const { current, navigate: navigateRaw, goBack, switchTab: switchTabRaw, navParam } = useNavigation(initialScreen());
  const { status, userId } = useAuth();
  usePrefetchAppData();

  const navigate = useCallback(
    (s: Screen, param?: string) => {
      prefetchForScreen(s, userId);
      trackRecentUse(s, param);
      navigateRaw(s, param);
    },
    [navigateRaw, userId],
  );
  const switchTab = useCallback(
    (s: Screen) => {
      prefetchForScreen(s, userId);
      switchTabRaw(s);
    },
    [switchTabRaw, userId],
  );

  // Deep link: ?pay=CODE | /pay/CODE | #/pay/CODE → payment page (persist for post-auth)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      let pay = params.get('pay') || params.get('claim') || '';
      if (!pay) {
        const path = window.location.pathname || '';
        const m = path.match(/\/pay\/([A-Za-z0-9_-]+)/i);
        if (m) pay = m[1];
      }
      if (!pay && window.location.hash) {
        const hm = window.location.hash.match(/pay[=/]([A-Za-z0-9_-]+)/i);
        if (hm) pay = hm[1];
      }
      if (pay) {
        setPendingPay(pay);
        navigate('pay', pay);
        window.history.replaceState({}, '', window.location.pathname || '/');
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [themePref, setThemePref] = useState<'system' | 'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('convia.theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {}
    return 'system';
  });
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : true,
  );
  const darkMode = themePref === 'dark' || (themePref === 'system' && systemDark);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('convia.theme', themePref);
    } catch {}
  }, [darkMode, themePref]);

  const setTheme = (pref: 'system' | 'light' | 'dark') => setThemePref(pref);
  const toggleDark = () => setThemePref((p) => (darkMode ? 'light' : 'dark'));
  // When auth finishes loading, bounce authenticated users off login/signup
  // and anonymous users off main tabs if they hit a deep link without a session.
  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'authenticated' && (current === 'login' || current === 'signup' || current === 'onboarding')) {
      markOnboardingSeen();
      // Resume payment invoice — do NOT clear pending here (PayScreen clears after load).
      // Clearing here raced with AuthScreen.finishAuth and bounced users to home.
      const pending = getPendingPay();
      if (pending) {
        navigate('pay', pending);
        return;
      }
      switchTab('home');
      return;
    }
    // Sign-out, expired session, or revoked tokens: leave the app shell immediately.
    // Do not wait for a full page refresh.
    if (status === 'anonymous') {
      const authScreens = new Set(['login', 'signup', 'forgot-password', 'onboarding']);
      const publicScreens = new Set(['pay']);
      if (!authScreens.has(current) && !publicScreens.has(current)) {
        markOnboardingSeen();
        navigate('signup');
      }
    }
  }, [status, current, switchTab, navigate]);

  // System push tap → open history / kyc / notifications etc.
  useEffect(() => {
    if (status !== 'authenticated') return;
    void setupNotificationNavigation(navigate);
  }, [status, navigate]);

  const showNav = NAV_VISIBLE.includes(current);
  const activeTab: Screen =
    current === 'home' || current === 'wallet'
      ? 'home'
      : current === 'explore'
        ? 'explore'
        : current === 'pay-hub' ||
            current === 'airtime' ||
            current === 'data' ||
            current === 'electricity' ||
            current === 'tv'
          ? 'pay-hub'
          : current === 'swap'
            ? 'swap'
            : 'home';

  const renderScreen = () => {
    const commonProps = { navigate, goBack };

    switch (current) {
      case 'onboarding':
        return (
          <motion.div key="onboarding" {...fadeIn} className="absolute inset-0">
            <OnboardingScreen navigate={navigate} switchTab={switchTab} />
          </motion.div>
        );
      case 'home':
        return (
          <motion.div key="home" {...fadeIn} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <HomeScreen navigate={navigate} darkMode={darkMode} toggleDark={toggleDark} />
          </motion.div>
        );
      case 'wallet':
        // Merged into Home hub — same UI as home
        return (
          <motion.div key="wallet" {...fadeIn} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <HomeScreen navigate={navigate} darkMode={darkMode} toggleDark={toggleDark} />
          </motion.div>
        );
      case 'profile':
        return (
          <motion.div key="profile" {...slideRight} className="absolute inset-0 flex flex-col">
            <ProfileScreen navigate={navigate} goBack={goBack} darkMode={darkMode} toggleDark={toggleDark} />
          </motion.div>
        );
      case 'rates':
        return (
          <motion.div key="rates" {...slideRight} className="absolute inset-0 flex flex-col">
            <RatesScreen goBack={goBack} />
          </motion.div>
        );
      case 'explore':
        return (
          <motion.div key="explore" {...fadeIn} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <ExploreScreen navigate={navigate} />
          </motion.div>
        );

      // Sub-screens (slide up)
      case 'request':
        return (
          <div className="flex flex-col h-full">
            <RequestMoneyScreen goBack={goBack} navigate={navigate} />
          </div>
        );
      case 'send':
        // Legacy "send" route → unified withdraw (on-chain + internal)
        return (
          <motion.div key="withdraw-from-send" {...slideRight} className="absolute inset-0">
            <FeatureGated screen="withdraw" goBack={goBack}>
              <WithdrawScreen goBack={goBack} navigate={navigate} presetSymbol={navParam} />
            </FeatureGated>
          </motion.div>
        );
      case 'receive':
        // Receive merged into Deposit
        return (
          <motion.div key="deposit-from-receive" {...slideRight} className="absolute inset-0">
            <DepositScreen goBack={goBack} navigate={navigate} presetSymbol={navParam} />
          </motion.div>
        );
      case 'scan':
        return (
          <motion.div key="scan" {...slideRight} className="absolute inset-0">
            <ScanScreen goBack={goBack} navigate={navigate} />
          </motion.div>
        );
      case 'history':
        return (
          <motion.div key="history" {...slideRight} className="absolute inset-0">
            <HistoryScreen goBack={goBack} />
          </motion.div>
        );
      case 'swap':
        return (
          <motion.div key="swap" {...slideRight} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <FeatureGated screen="swap" goBack={goBack}>
            <SwapScreen goBack={goBack} navigate={navigate} presetSymbol={navParam} />
            </FeatureGated>
          </motion.div>
        );
      case 'offramp': // now the cash screen (convert, then withdraw)
        return (
          <motion.div key="offramp" {...slideRight} className="absolute inset-0">
            <CashScreen goBack={goBack} navigate={navigate} />
          </motion.div>
        );
      /* OFFRAMP DISABLED
      case 'offramp':
        return (
          <motion.div key="offramp" {...slideRight} className="absolute inset-0">
            <FeatureGated screen="offramp" goBack={goBack}>
            <OffRampScreen goBack={goBack} navigate={navigate} presetSymbol={navParam} />
            </FeatureGated>
          </motion.div>
        );
      */
      case 'onramp':
        return (
          <motion.div key="onramp" {...slideRight} className="absolute inset-0">
            <FeatureGated screen="onramp" goBack={goBack}>
            <OnRampScreen goBack={goBack} presetSymbol={navParam} />
            </FeatureGated>
          </motion.div>
        );
      case 'deposit':
        return (
          <motion.div key="deposit" {...slideRight} className="absolute inset-0">
            <DepositScreen goBack={goBack} navigate={navigate} presetSymbol={navParam} />
          </motion.div>
        );
      case 'withdraw':
        return (
          <motion.div key="withdraw" {...slideRight} className="absolute inset-0">
            <FeatureGated screen="withdraw" goBack={goBack}>
            <WithdrawScreen goBack={goBack} navigate={navigate} presetSymbol={navParam} />
            </FeatureGated>
          </motion.div>
        );
      case 'notifications':
        return (
          <motion.div key="notifications" {...slideRight} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <NotificationsScreen goBack={goBack} navigate={navigate} />
          </motion.div>
        );
      case 'rewards':
        return (
          <motion.div key="rewards" {...slideRight} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <RewardsScreen goBack={goBack} />
          </motion.div>
        );
      case 'settings':
        return (
          <motion.div key="settings" {...slideRight} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <SettingsScreen goBack={goBack} navigate={navigate} darkMode={darkMode} themePref={themePref} setThemePref={setTheme} toggleDark={toggleDark} />
          </motion.div>
        );
      case 'limits':
        return (
          <motion.div key="limits" {...slideRight} className="absolute inset-0">
            <LimitsScreen goBack={goBack} navigate={navigate} />
          </motion.div>
        );
      case 'account-security':
        return (
          <motion.div key="account-security" {...slideRight} className="absolute inset-0">
            <AccountSecurityScreen goBack={goBack} />
          </motion.div>
        );
      case 'security':
        return (
          <motion.div key="security" {...slideRight} className="absolute inset-0">
            <SecurityScreen goBack={goBack} />
          </motion.div>
        );
      case 'account-setup':
        return (
          <motion.div key="account-setup" {...slideRight} className="absolute inset-0">
            <AccountSetupScreen goBack={goBack} navigate={navigate} />
          </motion.div>
        );
      case 'kyc':
        return (
          <motion.div key="kyc" {...slideRight} className="absolute inset-0">
            <KYCScreen goBack={goBack} />
          </motion.div>
        );
      case 'chat':
        return (
          <motion.div key="chat" {...slideRight} className="absolute inset-0">
            <SupportCenterScreen goBack={goBack} navigate={navigate} />
          </motion.div>
        );
      case 'support-center':
        return (
          <motion.div key="support-center" {...slideRight} className="absolute inset-0">
            <SupportCenterScreen goBack={goBack} />
          </motion.div>
        );
      case 'portfolio':
        return (
          <motion.div key="portfolio" {...fadeIn} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <HomeScreen navigate={navigate} darkMode={darkMode} toggleDark={toggleDark} />
          </motion.div>
        );
      case 'login':
        return (
          <motion.div key="login" {...fadeIn} className="absolute inset-0">
            <AuthScreen mode="login" navigate={navigate} goBack={goBack} switchTab={switchTab} />
          </motion.div>
        );
      case 'signup':
        return (
          <motion.div key="signup" {...fadeIn} className="absolute inset-0">
            <AuthScreen mode="signup" navigate={navigate} goBack={goBack} switchTab={switchTab} />
          </motion.div>
        );
      case 'forgot-password':
        return (
          <motion.div key="forgot-password" {...fadeIn} className="absolute inset-0">
            <ResetPasswordScreen goBack={goBack} />
          </motion.div>
        );
      case 'help-center':
        return (
          <motion.div key="help-center" {...slideRight} className="absolute inset-0">
            <HelpCenterScreen goBack={goBack} />
          </motion.div>
        );
      case 'privacy':
        return (
          <motion.div key="privacy" {...slideRight} className="absolute inset-0">
            <LegalDocumentScreen doc="privacy" goBack={goBack} />
          </motion.div>
        );
      case 'terms':
        return (
          <motion.div key="terms" {...slideRight} className="absolute inset-0">
            <LegalDocumentScreen doc="terms" goBack={goBack} />
          </motion.div>
        );
      case 'about':
        return (
          <motion.div key="about" {...slideRight} className="absolute inset-0">
            <AboutScreen goBack={goBack} />
          </motion.div>
        );
      case 'pay-hub':
        return (
          <motion.div key="pay-hub" {...slideRight} className="absolute inset-0 flex flex-col" style={{ paddingBottom: LAYOUT.bottomNav }}>
            <PayHubScreen navigate={navigate} />
          </motion.div>
        );
      case 'airtime':
      case 'data':
      case 'electricity':
      case 'tv':
        return (
          <motion.div key={`util-${current}`} {...slideRight} className="absolute inset-0 flex flex-col">
            <FeatureGated screen={current === 'tv' ? 'tv' : current} goBack={goBack}>
              <ServicesScreen navigate={navigate} goBack={goBack} serviceId={current === 'tv' ? 'bills' : current} />
            </FeatureGated>
          </motion.div>
        );
      case 'services': {
        const legacyService =
          navParam === 'bills' || navParam === 'tv'
            ? 'bills'
            : navParam === 'data' || navParam === 'electricity' || navParam === 'airtime'
              ? navParam
              : 'airtime';
        return (
          <motion.div key="services-legacy" {...slideRight} className="absolute inset-0 flex flex-col">
            <FeatureGated screen={legacyService} goBack={goBack}>
              <ServicesScreen navigate={navigate} goBack={goBack} serviceId={legacyService} />
            </FeatureGated>
          </motion.div>
        );
      }
      case 'edit-profile':
        return (
          <motion.div key="edit-profile" {...slideRight} className="absolute inset-0">
            <EditProfileScreen goBack={goBack} />
          </motion.div>
        );
      case 'token':
        return (
          <motion.div key={`token-${navParam || 'na'}`} {...slideRight} className="absolute inset-0">
            <TokenDetailScreen symbol={navParam || ''} goBack={goBack} navigate={navigate} />
          </motion.div>
        );

      case 'giveaway':
        return (
          <motion.div key="giveaway" {...slideRight} className="absolute inset-0">
            <GiveawayScreen goBack={goBack} />
          </motion.div>
        );

      case 'request-link':
        return (
          <motion.div key="request-link" {...slideRight} className="absolute inset-0">
            <RequestLinkScreen goBack={goBack} />
          </motion.div>
        );
      case 'pay':
        return (
          <motion.div key={`pay-${navParam || 'na'}`} {...slideRight} className="absolute inset-0">
            <PayScreen code={navParam || ''} goBack={goBack} navigate={navigate} />
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={darkMode ? 'dark' : ''} style={{ width: '100%', height: '100%' }}>
        <MaintenanceGate>
        <div
          className="relative flex flex-col overflow-hidden"
          style={{
            width: '100vw',
            height: '100dvh',
            background: 'var(--background)',
          }}
        >
          <div className="relative flex-1 overflow-hidden" style={{ background: 'var(--background)' }}>
            <AnimatePresence mode="wait">{renderScreen()}</AnimatePresence>
          </div>

          {showNav && (
            <div className="absolute bottom-0 left-0 right-0 z-40">
              <BottomNav
                activeTab={activeTab as Screen}
                onNavigate={switchTab}
                onSwap={() => { navigate('swap'); }}
              />
            </div>
          )}
        </div>
        </MaintenanceGate>
      </div>
    </MotionConfig>
  );
}
