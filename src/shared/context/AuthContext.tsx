import { queryClient } from '../query/queryClient';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  bindAuthHandlers,
  loadStoredSession,
  persistSession,
} from '../api/client';
import * as authApi from '../api/auth';
import { setupNativePush } from '../native/nativeShell';
import type { SessionTokens } from '../api/types';
import { ApiError } from '../api/types';
import { cacheInvalidate } from '../cache/queryCache';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

type AuthContextValue = {
  status: AuthStatus;
  session: SessionTokens | null;
  userId: string | null;
  email: string | null;
  username: string | null;
  displayName: string | null;
  login: (email: string, password: string, totpCode?: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    names: { firstName: string; lastName: string; middleName?: string },
    username?: string,
    referralCode: string | undefined,
    signupToken: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  setSession: (s: SessionTokens | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<SessionTokens | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const setSession = useCallback((s: SessionTokens | null) => {
    setSessionState(s);
    persistSession(s);
    setStatus(s ? 'authenticated' : 'anonymous');
  }, []);

  useEffect(() => {
    const stored = loadStoredSession();
    setSessionState(stored);
    setStatus(stored ? 'authenticated' : 'anonymous');

    // Other tabs / native shell cleared session → leave app shell immediately
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'convia.session') return;
      if (!e.newValue) {
        setSessionState(null);
        setStatus('anonymous');
        cacheInvalidate();
        queryClient.clear();
      }
    };
    window.addEventListener('storage', onStorage);

    bindAuthHandlers({
      getTokens: () => {
        try {
          const raw = localStorage.getItem('convia.session');
          return raw ? (JSON.parse(raw) as SessionTokens) : null;
        } catch {
          return null;
        }
      },
      setTokens: (s) => {
        persistSession(s);
        setSessionState(s);
        setStatus(s ? 'authenticated' : 'anonymous');
      },
      onAuthFailure: () => {
        persistSession(null);
        setSessionState(null);
        setStatus('anonymous');
        cacheInvalidate();
        queryClient.clear();
      },
    });
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const uid = session?.userId;
    if (!uid) return;
    void setupNativePush(uid);
    const t1 = window.setTimeout(() => void setupNativePush(uid), 2000);
    const t2 = window.setTimeout(() => void setupNativePush(uid), 8000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [session?.userId]);

    const login = useCallback(
    async (email: string, password: string, totpCode?: string) => {
      const deviceId =
        typeof localStorage !== 'undefined'
          ? localStorage.getItem('convia.deviceId') || undefined
          : undefined;
      const res = await authApi.login({ email, password, deviceId, ...(totpCode ? { totpCode } : {}) });
      setSession({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        sessionId: res.sessionId,
        userId: res.userId,
        username: res.username,
        displayName: res.displayName,
        preferredCurrency: res.preferredCurrency,
        country: res.country,
        email,
      });
    },
    [setSession],
  );

  const register = useCallback(
    async (
      email: string,
      password: string,
      names: { firstName: string; lastName: string; middleName?: string },
      username?: string,
      referralCode: string | undefined,
      signupToken: string,
    ) => {
      const payload: {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
        middleName?: string;
        username?: string;
        referralCode?: string;
        signupToken: string;
      } = {
        email,
        password,
        firstName: names.firstName.trim(),
        lastName: names.lastName.trim(),
        signupToken,
      };
      if (names.middleName?.trim()) payload.middleName = names.middleName.trim();
      if (username && username.trim().length >= 3) {
        payload.username = username.trim().toLowerCase();
      }
      if (referralCode && referralCode.trim().length >= 4) {
        payload.referralCode = referralCode.trim().toUpperCase();
      }
      const res = await authApi.register(payload);
      setSession({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        sessionId: res.sessionId,
        userId: res.userId,
        username: res.username || payload.username,
        email,
      });
    },
    [setSession],
  );

  const logout = useCallback(async () => {
    const sid = session?.sessionId;
    try {
      if (sid) await authApi.logout(sid);
    } catch (err) {
      if (!(err instanceof ApiError)) {
        // ignore
      }
    } finally {
      cacheInvalidate();
      queryClient.clear();
      setSession(null);
    }
  }, [session?.sessionId, setSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      userId: session?.userId ?? null,
      email: session?.email ?? null,
      username: session?.username ?? null,
      displayName: session?.displayName ?? null,
      login,
      register,
      logout,
      setSession,
    }),
    [status, session, login, register, logout, setSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
