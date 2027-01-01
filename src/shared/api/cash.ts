import { api } from './client';

export type CashState = {
  available: boolean;
  setting: { enabled: boolean; currency: string | null };
  balances: { currency: string; balance: string }[];
};
export type SellQuote = { received: string; fee: string; currency: string };

export const getCash = (userId: string) => api.get<CashState>(`/auto-convert/${userId}`);
export const getSellQuote = (asset: string, amount: string, currency: string) =>
  api.get<SellQuote>(`/auto-convert/sell-quote?${new URLSearchParams({ asset, amount, currency })}`);
export const sellToCash = (body: object, key: string) =>
  api.post('/auto-convert/sell', body, { headers: { 'Idempotency-Key': key } });
export type Transfer = { currency: string; status: string; bankCode: string; bankName: string; accountNumber: string; accountName: string };
export const getTransfers = (userId: string) => api.get<Transfer[]>(`/fiat-withdrawals/${userId}`);
export const lookupRecipient = (userId: string, currency: string, bankCode: string, accountNumber: string) =>
  api.get<{ accountName: string | null }>(`/fiat-withdrawals/lookup/${userId}?${new URLSearchParams({ currency, bankCode, accountNumber })}`);
export const transferCash = (body: object, key: string) =>
  api.post('/fiat-withdrawals', body, { headers: { 'Idempotency-Key': key } });
export const setAutoConvert = (body: object, on: boolean) => api.post(on ? '/auto-convert' : '/auto-convert/off', body);
