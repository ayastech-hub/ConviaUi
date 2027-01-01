import { api } from './client';

export type FiatLimitRow = {
  currency: string;
  onrampMin: number;
  offrampMin: number;
};

export type FiatLimitsResponse = {
  multiplier: number;
  limits: FiatLimitRow[];
};

export function fetchFiatLimits(): Promise<FiatLimitsResponse> {
  return api.get<FiatLimitsResponse>('/fiat/local/limits');
}

export function limitFor(limits: FiatLimitsResponse | null, currency: string): FiatLimitRow | null {
  const c = currency.toUpperCase();
  return limits?.limits?.find((limit) => limit.currency.toUpperCase() === c) || null;
}
