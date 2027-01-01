import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useWalletAssets } from '../../../shared/hooks/useWalletAssets';
import { listBanks, type DirectoryBank } from '../../../shared/api/banks';
import { newIdempotencyKey } from '../../../shared/api/client';
import * as cash from '../../../shared/api/cash';
import { ApiError } from '../../../shared/api/types';

const CURRENCIES = ['NGN', 'GHS', 'KES', 'ZAR', 'UGX'];
const field = 'w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 text-base text-[var(--foreground)]';
const money = (v: string, c: string) => `${c} ${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

export function CashScreen({ goBack, navigate }: { goBack: () => void; navigate: (s: any) => void }) {
  const { userId } = useAuth();
  const { assets } = useWalletAssets() as any;
  const [tab, setTab] = useState<'convert' | 'transfer'>('convert');
  const [state, setState] = useState<cash.CashState | null>(null);
  const [banks, setBanks] = useState<DirectoryBank[]>([]);
  const [recent, setRecent] = useState<cash.Transfer[]>([]);
  const [acct, setAcct] = useState('');
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('NGN');
  const [asset, setAsset] = useState('USDT');
  const [bankCode, setBankCode] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [needsTotp, setNeedsTotp] = useState(false);
  const [quote, setQuote] = useState<cash.SellQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const key = useRef(newIdempotencyKey());

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const [s, b] = await Promise.all([cash.getCash(userId), cash.getTransfers(userId)]);
      setState(s); setRecent(b);
    } catch { setNote({ ok: false, text: 'Could not load your cash balance.' }); }
  }, [userId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { key.current = newIdempotencyKey(); }, [tab, amount, asset, currency, bankCode, acct]);
  useEffect(() => {
    let live = true;
    setBanks([]);
    listBanks(currency.slice(0, 2)).then((r) => live && setBanks(r.banks)).catch(() => undefined);
    return () => { live = false; };
  }, [currency]);
  useEffect(() => {
    setName('');
    if (currency !== 'NGN' || !userId || !bankCode || acct.length !== 10) return;
    let live = true;
    cash.lookupRecipient(userId, currency, bankCode, acct)
      .then((r) => live && setName(r.accountName ?? ''))
      .catch(() => live && setNote({ ok: false, text: 'We could not find that account.' }));
    return () => { live = false; };
  }, [userId, currency, bankCode, acct]);
  useEffect(() => {
    setQuote(null);
    if (tab !== 'convert' || !(Number(amount) > 0)) return;
    let live = true;
    const t = setTimeout(() => cash.getSellQuote(asset, amount, currency).then((q) => live && setQuote(q)).catch(() => undefined), 400);
    return () => { live = false; clearTimeout(t); };
  }, [tab, amount, asset, currency]);

  const balanceOf = (c: string) => state?.balances.find((b) => b.currency === c)?.balance ?? '0';
  const bank = banks.find((b) => b.code === bankCode);
  const recipients = [...new Map(recent.filter((r) => r.currency === currency && r.status !== 'failed')
    .map((r) => [`${r.bankCode}:${r.accountNumber}`, r])).values()].slice(0, 5);
  const held = assets?.find((a: any) => a.symbol === asset)?.balance ?? 0;

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true); setNote(null);
    try {
      await action();
      setNote({ ok: true, text: done }); setAmount(''); setPin(''); setTotpCode('');
      await load();
    } catch (e) {
      const code = e instanceof ApiError ? String((e as any).code ?? (e as any).body?.code ?? '') : '';
      if (code.startsWith('totp_')) setNeedsTotp(true);
      setNote({ ok: false, text: e instanceof Error ? e.message : 'Something went wrong.' });
    } finally { setBusy(false); }
  }
  const auth = { userId, pin, ...(totpCode ? { totpCode } : {}) };
  const ready = !busy && pin.length === 6 && Number(amount) > 0 && (tab === 'convert' ? !!quote : !!bank && acct.length >= 6 && name.trim().length > 1);
  const submit = () => tab === 'convert'
    ? run(() => cash.sellToCash({ ...auth, asset, currency, amount, minReceive: quote!.received }, key.current), 'Converted. The money is in your cash balance.')
    : run(() => cash.transferCash({ ...auth, currency, bankCode, bankName: bank!.name, accountNumber: acct, accountName: name, amount }, key.current), 'Transfer requested. We will notify you when it is paid.');

  return (
    <div className="h-full overflow-y-auto px-4 pb-10 pt-[calc(env(safe-area-inset-top)+16px)] space-y-3 text-[var(--foreground)]">
      <button onClick={goBack} className="py-2 text-sm text-[var(--muted-foreground)]">← Back</button>
      <div className="rounded-3xl bg-[var(--card)] border border-[var(--border)] p-5">
        <p className="text-sm text-[var(--muted-foreground)]">Cash balance</p>
        <p className="text-3xl font-bold">{state ? money(balanceOf(currency), currency) : '…'}</p>
        <select className="mt-2 bg-transparent text-sm" value={currency} onChange={(e) => { setCurrency(e.target.value); setBankCode(''); setAcct(''); setName(''); }}>
          {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--card)] p-1">
        {(['convert', 'transfer'] as const).map((t) => (
          <button key={t} onClick={() => { setTab(t); setAmount(''); setNote(null); }}
            className={`rounded-xl py-3 font-semibold ${tab === t ? 'bg-[var(--foreground)] text-[var(--background)]' : ''}`}>
            {t === 'convert' ? '1. Convert' : '2. Transfer'}
          </button>
        ))}
      </div>
      {tab === 'convert' ? (
        <>
          <select className={field} value={asset} onChange={(e) => setAsset(e.target.value)}>
            {(assets?.length ? assets.map((a: any) => a.symbol) : ['USDT']).map((s: string) => <option key={s}>{s}</option>)}
          </select>
          <button onClick={() => setAmount(String(held))} className="text-xs text-[var(--muted-foreground)]">Available: {held} {asset} · Use all</button>
        </>
      ) : (
        <>
          {recipients.length > 0 && (
            <div>
              <p className="mb-2 text-sm text-[var(--muted-foreground)]">Recent</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {recipients.map((r) => (
                  <button key={`${r.bankCode}:${r.accountNumber}`} onClick={() => { setBankCode(r.bankCode); setAcct(r.accountNumber); setName(r.accountName); }}
                    className="min-w-[132px] rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 text-left">
                    <span className="block truncate text-sm font-semibold">{r.accountName}</span>
                    <span className="block truncate text-xs text-[var(--muted-foreground)]">{r.bankName} ••{r.accountNumber.slice(-4)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <select className={field} value={bankCode} onChange={(e) => setBankCode(e.target.value)}>
            <option value="">Choose bank</option>
            {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
          </select>
          <input className={field} inputMode="numeric" maxLength={20} placeholder="Account number"
            value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, ''))} />
          {currency === 'NGN'
            ? name && <p className="px-1 text-sm font-semibold text-green-500">✓ {name}</p>
            : <input className={field} placeholder="Account holder name" value={name} onChange={(e) => setName(e.target.value)} />}
        </>
      )}
      <input className={`${field} text-2xl`} inputMode="decimal" placeholder={tab === 'convert' ? `Amount in ${asset}` : `Amount in ${currency}`}
        value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} />
      {quote && <p className="text-sm">You get <b>{money(quote.received, currency)}</b> · fee {money(quote.fee, currency)}</p>}
      <input className={field} type="password" inputMode="numeric" maxLength={6} placeholder="6-digit transaction PIN"
        value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
      {needsTotp && <input className={field} inputMode="numeric" maxLength={6} placeholder="Authenticator code"
        value={totpCode} onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))} />}
      {note && <p role="status" className={`text-sm ${note.ok ? 'text-green-500' : 'text-red-500'}`}>{note.text}</p>}
      <button disabled={!ready} onClick={submit} className="w-full rounded-2xl bg-[var(--foreground)] py-4 font-semibold text-[var(--background)] disabled:opacity-40">
        {busy ? 'Please wait…' : tab === 'convert' ? `Convert to ${currency}` : name ? `Transfer to ${name}` : 'Transfer'}
      </button>
      {state?.available && (
        <label className="flex items-center justify-between rounded-2xl border border-[var(--border)] p-4">
          <span className="text-sm"><b>Auto-convert new deposits</b><br />
            <span className="text-[var(--muted-foreground)]">{state.setting.enabled ? `On, into ${state.setting.currency}` : 'Off. Enter your PIN to turn on.'}</span></span>
          <input type="checkbox" className="h-6 w-6" checked={state.setting.enabled} disabled={busy || (!state.setting.enabled && pin.length !== 6)}
            onChange={(e) => run(() => cash.setAutoConvert({ ...auth, currency }, e.target.checked), 'Auto-convert updated.')} />
        </label>
      )}
    </div>
  );
}
