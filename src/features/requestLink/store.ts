import * as requestLinksApi from '../../shared/api/requestLinks';
import type { ApiRequestLink } from '../../shared/api/requestLinks';
import { ApiError } from '../../shared/api/types';
import type { PaymentRequest } from './types';

function mapStatus(status: string): PaymentRequest['status'] {
  const value = String(status || '').trim().toLowerCase();
  if (['paid', 'completed', 'settled', 'credited'].includes(value)) return 'paid';
  if (['cancelled', 'canceled'].includes(value)) return 'cancelled';
  if (value === 'expired') return 'expired';
  if (['pending', 'processing', 'queued'].includes(value)) return 'processing';
  if (value === 'open' || value === 'created') return 'open';
  return 'unknown';
}

export function mapApiLink(row: ApiRequestLink): PaymentRequest {
  const amountStr = String(row.amount ?? '');
  const amount = Number(amountStr);
  const requester = row.requester;
  const creatorLabel =
    requester?.displayName?.trim() ||
    requester?.username?.trim() ||
    row.requesterUsername?.trim() ||
    'Convia user';

  return {
    id: row.id,
    code: row.code,
    asset: row.asset,
    amount: Number.isFinite(amount) ? amount : 0,
    amountStr,
    note: row.note || '',
    status: mapStatus(row.status),
    expiresAt: row.expiresAt || '',
    createdAt: row.createdAt || '',
    creatorId: row.requesterId || '',
    creatorLabel,
    creatorAvatar: requester?.avatarUrl ?? null,
    paidBy: undefined,
    paidAt: undefined,
  };
}

export async function listRequests(): Promise<PaymentRequest[]> {
  const res = await requestLinksApi.listMyRequestLinks();
  return (res.items || [])
    .map(mapApiLink)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function getRequest(idOrCode: string): Promise<PaymentRequest | null> {
  const code = idOrCode.trim();
  try {
    const row = await requestLinksApi.getRequestLinkByCode(code);
    return mapApiLink(row);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function createRequest(input: {
  asset: string;
  amount: string;
  note: string;
  expiresAt: string;
  pin?: string;
  idempotencyKey: string;
}): Promise<PaymentRequest> {
  const row = await requestLinksApi.createRequestLink({
    asset: input.asset,
    amount: String(input.amount).trim(),
    note: input.note || undefined,
    expiresAt: input.expiresAt,
    pin: input.pin,
    idempotencyKey: input.idempotencyKey,
  });
  return mapApiLink(row);
}

export async function cancelRequest(id: string): Promise<PaymentRequest> {
  const row = await requestLinksApi.cancelRequestLink(id);
  return mapApiLink(row);
}

export async function payRequest(
  code: string,
  payerId: string,
  pin: string,
  idempotencyKey: string,
): Promise<
  | { ok: true; status: 'paid' | 'processing' | 'unknown'; request: PaymentRequest }
  | { ok: false; error: string; code?: string; uncertain?: boolean }
> {
  try {
    const response = await requestLinksApi.payRequestLink(code.trim(), pin, payerId, idempotencyKey);
    const status = mapStatus(response.status);
    let request: PaymentRequest | null = null;
    try {
      request = await getRequest(code);
    } catch {
      request = null;
    }
    const fallback: PaymentRequest = {
      id: response.id,
      code: code.trim().toUpperCase(),
      asset: response.asset,
      amount: Number(response.amount) || 0,
      amountStr: String(response.amount || ''),
      note: '',
      status,
      expiresAt: '',
      createdAt: '',
      creatorId: '',
      creatorLabel: 'Convia user',
    };
    const finalStatus = request?.status === 'paid'
      ? 'paid'
      : request?.status === 'processing'
        ? 'processing'
        : status === 'paid'
          ? 'paid'
          : status === 'processing'
            ? 'processing'
            : 'unknown';
    const finalRequest = { ...(request || fallback), status: finalStatus };
    return {
      ok: true,
      status: finalStatus,
      request: finalRequest,
    };
  } catch (error: unknown) {
    const apiError = error instanceof ApiError ? error : null;
    const body = apiError?.body;
    const code = String(apiError?.code || body?.code || '');
    const message = String(body?.message || apiError?.message || 'Payment could not be completed.');
    const definitive = Boolean(apiError && apiError.status >= 400 && apiError.status < 500 && apiError.status !== 409);
    return {
      ok: false,
      error: definitive ? message : 'We could not confirm whether this invoice payment completed. Check History before trying again.',
      code: code || undefined,
      uncertain: !definitive,
    };
  }
}
