import type { HoldingView } from '../api/portfolio';
import type { ApiTransaction } from '../api/transactions';
import type { Asset, Transaction } from '../data/mockData';

const ASSET_META: Record<string, { name: string; color: string; bgColor: string; chains: string[] }> = {
  BTC: { name: 'Bitcoin', color: '#F7931A', bgColor: 'rgba(247,147,26,0.15)', chains: ['Bitcoin'] },
  ETH: { name: 'Ethereum', color: '#627EEA', bgColor: 'rgba(98,126,234,0.15)', chains: ['Ethereum'] },
  SOL: { name: 'Solana', color: '#9945FF', bgColor: 'rgba(153,69,255,0.15)', chains: ['Solana'] },
  USD: { name: 'US Dollar', color: '#26A17B', bgColor: 'rgba(38,161,123,0.15)', chains: [] },
  USDT: { name: 'Tether USD', color: '#26A17B', bgColor: 'rgba(38,161,123,0.15)', chains: ['Ethereum', 'Tron'] },
  USDC: { name: 'USD Coin', color: '#2775CA', bgColor: 'rgba(39,117,202,0.15)', chains: ['Ethereum'] },
  BNB: { name: 'BNB', color: '#F3BA2F', bgColor: 'rgba(243,186,47,0.15)', chains: ['BSC'] },
  TRX: { name: 'TRON', color: '#FF0013', bgColor: 'rgba(255,0,19,0.15)', chains: ['Tron'] },
  POL: { name: 'Polygon', color: '#8247E5', bgColor: 'rgba(130,71,229,0.15)', chains: ['Polygon'] },
};

export function holdingToAsset(h: HoldingView): Asset {
  const meta = ASSET_META[h.asset] || {
    name: h.asset,
    color: '#71717A',
    bgColor: 'rgba(113,113,122,0.15)',
    chains: [],
  };
  const price = Number(h.priceUsd) || 0;
  const balance = Number(h.quantity) || 0;
  const valueUSD = Number(h.valueUsd) || balance * price;
  return {
    id: h.asset.toLowerCase(),
    symbol: h.asset,
    name: meta.name,
    price,
    change24h: 0,
    balance,
    valueUSD,
    color: meta.color,
    bgColor: meta.bgColor,
    chains: meta.chains,
    sparkline: [],
  };
}

function mapBillCategory(t: ApiTransaction): Transaction['type'] | null {
  const meta = (t.metadata || {}) as Record<string, unknown>;
  const cat = String(
    t.category || meta.category || meta.service || meta.serviceLabel || '',
  ).toLowerCase();
  const ref = String(meta.billRef || '');
  const fromRef = ref.includes(':') ? ref.split(':')[0].toLowerCase() : '';
  const c = cat || fromRef;
  const title = String(t.title || '').toLowerCase();
  if (c === 'airtime' || title.includes('airtime')) return 'airtime';
  if (c === 'data' || title.includes('mobile data') || title.includes('data')) return 'data';
  if (c === 'electricity' || c === 'power' || title.includes('electric')) return 'electricity';
  if (c === 'cable' || c === 'tv' || c === 'bills' || title.includes('cable') || title.includes('tv')) return 'cable';
  if (c === 'betting' || title.includes('betting')) return 'betting';
  if (String(t.type || '').includes('bill') || title.includes('bill')) return 'bill';
  return null;
}

function mapType(t: ApiTransaction): Transaction['type'] {
  const raw = `${t.type || ''} ${t.title || ''} ${t.kind || ''}`.toLowerCase();
  if (raw.includes('network_fee') || raw.includes('network fee')) return 'withdraw';
  if (raw.includes('swap')) return 'swap';
  if (raw.includes('giveaway')) return 'giveaway';
  if (raw.includes('money_request') || raw.includes('request_link') || raw.includes('request')) return 'request';
  if (raw.includes('reward') || raw.includes('referral')) return 'reward';
  // Refund / release credits must NOT look like outgoing withdrawals
  if (
    raw.includes('withdraw_release') ||
    raw.includes('withdrawal refund') ||
    raw.includes('withdraw refund') ||
    (raw.includes('refund') && (raw.includes('withdraw') || t.direction === 'credit'))
  ) {
    return 'receive';
  }
  if (raw.includes('withdraw') || raw.includes('withdrawal') || t.kind === 'withdrawal') return 'withdraw';

  // Bills / utilities — never map to sell
  const bill = mapBillCategory(t);
  if (bill) return bill;
  if (String(t.type || '') === 'bill_payment') return 'bill';

  // On-ramp = Buy; crypto deposit stays Deposit
  if (raw.includes('fiat_onramp') || (raw.includes('onramp') && !raw.includes('offramp')) || raw === 'buy')
    return 'buy';
  if (
    raw.includes('deposit') ||
    t.type === 'deposit_request' ||
    t.kind === 'deposit'
  )
    return 'deposit';

  // Off-ramp only = Sell
  if (raw.includes('offramp') || raw.includes('cash out') || (raw === 'sell' && !raw.includes('bill')))
    return 'sell';

  if (t.direction === 'credit') return 'receive';
  if (t.direction === 'debit') return 'send';
  return 'send';
}

function mapStatus(s: string): Transaction['status'] {
  const v = (s || '').trim().toLowerCase();
  if (v.includes('revers')) return 'reversed';
  if (v.includes('fail') || v.includes('reject') || v.includes('cancel') || v.includes('expire')) return 'failed';
  if (v.includes('unknown') || v.includes('timeout') || v.includes('timed_out')) return 'unknown';
  if (v.includes('process')) return 'processing';
  if (v.includes('pend') || v.includes('queue') || v.includes('submitted') || v.includes('broadcast') || v.includes('needs_ops') || v.includes('review')) return 'pending';
  if (['completed', 'complete', 'confirmed', 'success', 'successful', 'settled', 'credited', 'approved'].includes(v)) return 'confirmed';
  return 'unknown';
}

function pickAssetTo(t: ApiTransaction): string | undefined {
  if (t.assetTo) return String(t.assetTo);
  const meta = (t.metadata || {}) as Record<string, unknown>;
  if (meta.to) return String(meta.to);
  if (meta.toAsset) return String(meta.toAsset);
  const credit = (t.entries || []).find((e) => e.direction === 'credit');
  if (credit?.asset) return credit.asset;
  return undefined;
}

function pickAmountTo(t: ApiTransaction): number | undefined {
  if (t.amountTo != null && t.amountTo !== '') return Number(t.amountTo) || undefined;
  const credit = (t.entries || []).find((e) => e.direction === 'credit');
  if (credit?.amount) return Number(credit.amount) || undefined;
  return undefined;
}

export function apiTxToUi(t: ApiTransaction): Transaction {
  const isSwap = mapType(t) === 'swap';
  // Prefer principal amount; ignore dust network-fee legs if any slip through
  let amount = Number(t.amount) || 0;
  if ((t.type || '').toLowerCase().includes('network_fee') && amount > 0 && amount < 1e-4) {
    amount = 0;
  }
  const amountTo = pickAmountTo(t);
  const assetTo = pickAssetTo(t);
  const created = t.createdAt ? new Date(t.createdAt) : null;
  const time = !created || Number.isNaN(created.getTime())
    ? ''
    : created.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const mapped = mapType(t);
  const meta = (t.metadata || {}) as Record<string, unknown>;
  const str = (k: string) => {
    const v = meta[k];
    return v != null && String(v).trim() ? String(v) : undefined;
  };
  const rawType = String(t.type || '').toLowerCase();
  let status = mapStatus(t.status);
  // Refund rows are not "confirmed withdrawals" — neutral completed refund
  if (rawType.includes('withdraw_release') || String(t.title || '').toLowerCase().includes('refund')) {
    status = 'confirmed'; // funds returned; label handled by title/type
  }
  const title =
    rawType.includes('withdraw_release')
      ? (t.title && t.title.toLowerCase().includes('refund') ? t.title : 'Withdrawal refund')
      : t.title || undefined;
  return {
    id: t.id,
    type: mapped,
    title,
    asset: t.asset || '—',
    assetTo: isSwap ? assetTo || undefined : assetTo,
    amount,
    amountTo: isSwap ? amountTo : amountTo,
    valueUSD: Number(meta.valueUsd ?? meta.amountUsd) > 0 ? Number(meta.valueUsd ?? meta.amountUsd) : 0,
    time,
    createdAt: t.createdAt || undefined,
    status,
    hash: t.txHash || str('txHash') || str('hash') || undefined,
    network: str('network') || str('chain') || str('chainKey') || undefined,
    chainKey: str('chainKey') || str('chain') || undefined,
    reference: str('reference') || str('externalPaymentRef') || str('paymentRef') || str('providerRef') || undefined,
    orderId: str('orderId') || str('depositRequestId') || str('withdrawalId') || str('quoteId') || undefined,
    feeAmount: str('feeAmount') || str('fee') || undefined,
    feeAsset: str('feeAsset') || str('feeCurrency') || undefined,
    fiatAmount: str('fiatAmount') || str('localAmount') || str('fiatOut') || undefined,
    fiatCurrency: str('fiatCurrency') || str('currency') || undefined,
    counterparty: str('counterparty') || str('toUser') || str('fromUser') || str('address') || undefined,
    address: str('address') || str('destination') || undefined,
    rawType: t.type || undefined,
  };
}

/** Drop internal / dust rows the UI should never show */
export function filterHistoryForUi(txs: Transaction[]): Transaction[] {
  return txs.filter((tx) => {
    if (tx.amount === 0 && tx.type !== 'swap') return false;
    // Dust gas mistaken as send
    if (tx.type === 'send' && tx.amount > 0 && tx.amount < 1e-5) return false;
    return true;
  });
}
