import { useEffect, useState } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { api } from '../../../shared/api/client';

type Limits = {
  tier: 'basic' | 'top';
  resetsAt: string;
  restriction: { until: string } | null;
  limits: { key: string; currency: string; cap: number; used: number; remaining: number }[];
};
const NAMES: Record<string, string> = { crypto: 'Crypto withdrawals', transfer: 'Bank transfers', airtime: 'Airtime', bills: 'Bills and services' };
const card = 'rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5';
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

export function LimitsScreen({ goBack, navigate }: { goBack: () => void; navigate: (s: any) => void }) {
  const { userId } = useAuth() as any;
  const [data, setData] = useState<Limits | null>(null);
  const [error, setError] = useState(false);
  const load = () => {
    setError(false);
    api.get<Limits>(`/limits/${userId}`).then(setData).catch(() => setError(true));
  };
  useEffect(load, [userId]);

  return (
    <div className="h-full overflow-y-auto px-4 pb-10 pt-[calc(env(safe-area-inset-top)+16px)] space-y-3 text-[var(--foreground)]">
      <button onClick={goBack} className="py-2 text-sm text-[var(--muted-foreground)]">← Back</button>
      <h1 className="text-2xl font-bold">Your limits</h1>
      {error && <button className={`${card} w-full`} onClick={load}>Could not load your limits. Tap to retry.</button>}
      {!data && !error && <div className={`${card} h-32 animate-pulse`} />}
      {data && (
        <>
          <p className="text-sm text-[var(--muted-foreground)]">
            {data.tier === 'top' ? 'Top' : 'Basic'} tier · resets {new Date(data.resetsAt).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
          </p>
          {data.restriction && (
            <p role="alert" className={`${card} text-red-500`}>Cash-outs are paused until {new Date(data.restriction.until).toLocaleString()}. Contact support.</p>
          )}
          {data.limits.map((l) => {
            const pct = l.cap ? Math.min(100, (l.used / l.cap) * 100) : 0;
            return (
              <section key={l.key} className={card}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{NAMES[l.key] ?? l.key}</span><span>{l.currency} {fmt(l.cap)} a day</span></div>
                <p className="mt-3 text-2xl font-bold">{fmt(l.remaining)} <span className="text-sm font-normal text-[var(--muted-foreground)]">left</span></p>
                <div role="progressbar" aria-label={NAMES[l.key]} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border)]">
                  <div className={`h-full rounded-full ${pct > 85 ? 'bg-red-500' : 'bg-[var(--foreground)]'}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">Used {l.currency} {fmt(l.used)}</p>
              </section>
            );
          })}
          <p className="text-sm text-[var(--muted-foreground)]">Deposits, gifts and transfers to other users have no limit.</p>
          {data.tier === 'basic' && (
            <button onClick={() => navigate('kyc')} className="w-full rounded-2xl bg-[var(--foreground)] py-4 font-semibold text-[var(--background)]">Verify more to raise limits</button>
          )}
        </>
      )}
    </div>
  );
}
