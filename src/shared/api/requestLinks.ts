import { api } from './client';

export type ApiRequestLink = {
  id: string;
  requesterId?: string;
  code: string;
  asset: string;
  amount: string;
  note?: string | null;
  status: string;
  expiresAt: string;
  createdAt: string;
  payPath?: string;
  requesterUsername?: string | null;
  requester?: {
    username?: string | null;
    displayName?: string | null;
    avatarUrl?: string | null;
  };
  requiresAuth?: boolean;
  message?: string;
};

export function createRequestLink(body: {
  asset: string;
  amount: string;
  note?: string;
  expiresAt?: string;
  pin?: string;
  idempotencyKey?: string;
}) {
  const { idempotencyKey, ...payload } = body;
  return api.post<ApiRequestLink>('/request-links', payload, {
    idempotent: true,
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
  });
}

export function listMyRequestLinks() {
  return api.get<{ items: ApiRequestLink[] }>('/request-links/mine');
}

export function getRequestLinkByCode(code: string) {
  return api.get<ApiRequestLink>(`/request-links/code/${encodeURIComponent(code)}`, { auth: false });
}

export function payRequestLink(code: string, pin: string, userId?: string, idempotencyKey?: string) {
  return api.post<{ id: string; status: string; asset: string; amount: string; ledgerTxId?: string }>(
    '/request-links/pay',
    {
      code,
      pin,
      ...(userId ? { userId } : {}),
    },
    { idempotent: true, headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined },
  );
}

export function cancelRequestLink(id: string) {
  return api.post<ApiRequestLink>(`/request-links/${encodeURIComponent(id)}/cancel`, {});
}
