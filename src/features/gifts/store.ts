import * as giveawaysApi from '../../shared/api/giveaways';
import type { ApiGiveaway } from '../../shared/api/giveaways';
import type { CardTheme, Gift, GiftKind, SplitMode } from './types';
import { ApiError } from '../../shared/api/types';

function mapStatus(s: string): Gift['status'] {
  const x = (s || '').toLowerCase();
  if (x === 'cancelled' || x === 'canceled') return 'cancelled';
  if (x === 'expired') return 'expired';
  if (x === 'completed' || x === 'fully_claimed' || x === 'claimed') return 'claimed';
  if (x === 'open' || x === 'active') return 'open';
  throw new Error('The giveaways service returned an unsupported status.');
}

function maskId(id: string): string {
  const s = (id || 'user').replace(/[^a-zA-Z0-9]/g, '');
  if (s.length < 4) return `${(s + 'user').slice(0, 2)}....${(s + '00').slice(-3)}`;
  return `${s.slice(0, 2)}....${s.slice(-3)}`;
}

/** Map backend giveaway → FE Gift model (giveaway kind only). */
export function mapApiGiveaway(row: ApiGiveaway): Gift {
  const total = Number(row.totalAmount);
  const remaining = Number(row.remainingAmount);
  const claimedCount = Number(row.claimCount);
  const slots = Number(row.maxClaims);
  if (
    !row.id ||
    !row.code ||
    !row.asset ||
    !row.creatorId ||
    !Number.isFinite(total) || total <= 0 ||
    !Number.isFinite(remaining) || remaining < 0 || remaining > total ||
    !Number.isInteger(claimedCount) || claimedCount < 0 ||
    !Number.isInteger(slots) || slots < 1 ||
    !['equal', 'random'].includes(row.splitType) ||
    !Number.isFinite(new Date(row.expiresAt).getTime()) ||
    !Number.isFinite(new Date(row.createdAt).getTime())
  ) {
    throw new Error('The giveaways service returned incomplete giveaway details.');
  }
  const status = mapStatus(row.status);
  return {
    id: row.id,
    kind: 'giveaway',
    code: row.code,
    asset: row.asset,
    totalAmount: total,
    remainingAmount: remaining,
    perClaimAmount: row.splitType === 'random' ? null : total / slots,
    slots,
    claimedCount,
    splitMode: row.splitType === 'random' ? 'random' : 'equal',
    note: row.message || '',
    expiresAt: row.expiresAt,
    status,
    createdAt: row.createdAt,
    creatorId: row.creatorId,
    creatorMask: maskId(row.creatorId),
    cardTheme: (row.theme as CardTheme) || 'classic',
    claims: [],
  };
}

export async function listGifts(_kind?: GiftKind): Promise<Gift[]> {
  const res = await giveawaysApi.listMyGiveaways();
  if (!res || !Array.isArray(res.items)) {
    throw new Error('The giveaways service returned an unsupported list response.');
  }
  return res.items.map(mapApiGiveaway).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listRecentClaims(limit = 8): Promise<
  { gift: Gift; amount: number; at: string; claimerMask: string; note: string }[]
> {
  const gifts = await listGifts('giveaway');
  const out: { gift: Gift; amount: number; at: string; claimerMask: string; note: string }[] = [];
  for (const gift of gifts.slice(0, 5)) {
    const claims = await giveawaysApi.listGiveawayClaims(gift.id);
    if (!claims || !Array.isArray(claims.items)) {
      throw new Error('The giveaways service returned an unsupported claims response.');
    }
    for (const claim of claims.items) {
      const amount = Number(claim.amount);
      if (!Number.isFinite(amount) || amount < 0) {
        throw new Error('The giveaways service returned an invalid claim amount.');
      }
      out.push({
        gift,
        amount,
        at: claim.createdAt,
        claimerMask: claim.claimerMask || maskId(claim.claimerId),
        note: gift.note,
      });
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

export async function getGift(idOrCode: string): Promise<Gift | null> {
  const q = idOrCode.trim();
  try {
    return mapApiGiveaway(await giveawaysApi.getGiveawayByCode(q));
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error;
    const mine = await listGifts();
    return mine.find((gift) => gift.id === q || gift.code.toUpperCase() === q.toUpperCase()) || null;
  }
}

export async function createGift(input: {
  kind: GiftKind;
  asset: string;
  totalAmount: number;
  slots: number;
  note: string;
  expiresAt: string;
  creatorId: string;
  splitMode?: SplitMode;
  cardTheme?: CardTheme;
  pin?: string;
}): Promise<Gift> {
  const row = await giveawaysApi.createGiveaway({
    asset: input.asset,
    amount: String(input.totalAmount),
    maxClaims: Math.max(1, Math.floor(input.slots)),
    splitType: input.splitMode === 'random' ? 'random' : 'equal',
    expiresAt: input.expiresAt,
    theme: input.cardTheme,
    message: input.note || undefined,
    pin: input.pin,
  });
  return mapApiGiveaway(row);
}

export async function claimGift(
  code: string,
  pin?: string,
  idempotencyKey?: string,
): Promise<{ ok: true; amount: number; asset: string; giveawayId: string } | { ok: false; error: string }> {
  try {
    const res = await giveawaysApi.claimGiveaway(code.trim(), pin, idempotencyKey);
    const amount = Number(res.amount);
    if (!res.giveawayId || !res.asset || !Number.isFinite(amount) || amount <= 0) {
      throw new Error('The claim response did not include a valid credited amount and asset.');
    }
    return { ok: true, amount, asset: res.asset, giveawayId: res.giveawayId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Claim failed. Check the giveaway status before retrying.';
    return { ok: false, error: message };
  }
}

export async function cancelGift(id: string, pin?: string): Promise<Gift> {
  return mapApiGiveaway(await giveawaysApi.cancelGiveaway(id, pin));
}
