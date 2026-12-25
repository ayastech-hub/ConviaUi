import { api } from './client';

export type KycLimitItem = {
  key: string;
  label: string;
  value: number | string;
  currency?: string;
  period?: string;
  scope?: string;
};

export type KycTierLimits = {
  currency?: string;
  items: KycLimitItem[];
};

export type KycRecord = {
  userId: string;
  status: 'none' | 'pending' | 'approved' | 'rejected' | 'action_required' | string;
  tier?: number;
  currentTier?: 0 | 1 | 2;
  countryCode?: string;
  identity?: { verifiedType?: string; maskedNumber?: string };
  identityType?: 'nin' | 'bvn' | string;
  nextStep?: { action?: string; requiredIdentityType?: 'nin' | 'bvn' | string };
  requirements?: {
    basic?: Array<{ key?: string; label: string; type?: string; required?: boolean }>;
    top?: Array<{ key?: string; label: string; type?: string; required?: boolean }>;
  };
  limitsByTier?: { basic?: KycTierLimits; top?: KycTierLimits };
  [key: string]: unknown;
};

export async function fetchKyc(userId: string): Promise<KycRecord | null> {
  try {
    return await api.get<KycRecord>(`/compliance/${userId}/kyc`);
  } catch (err: unknown) {
    const e = err as { status?: number; code?: string };
    if (e.status === 404 || e.code === 'not_found') return null;
    throw err;
  }
}
