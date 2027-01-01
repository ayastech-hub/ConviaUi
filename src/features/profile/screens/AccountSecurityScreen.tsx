import { useState } from 'react';
import QRCode from 'qrcode';
import { useAuth } from '../../../shared/context/AuthContext';
import { api } from '../../../shared/api/client';

const field = 'w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4';
const primary = 'w-full rounded-2xl bg-[var(--foreground)] py-4 font-semibold text-[var(--background)] disabled:opacity-40';

export function AccountSecurityScreen({ goBack }: { goBack: () => void }) {
  const { userId } = useAuth() as any;
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [code, setCode] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<string>) {
    setBusy(true); setNote('');
    try { setNote(await fn()); } catch (e) { setNote(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="h-full overflow-y-auto px-4 pb-10 pt-[calc(env(safe-area-inset-top)+16px)] space-y-3 text-[var(--foreground)]">
      <button onClick={goBack} className="py-2 text-sm text-[var(--muted-foreground)]">← Back</button>
      <h1 className="text-2xl font-bold">Two-factor authentication</h1>
      {!setup ? (
        <button className={primary} disabled={busy} onClick={() => run(async () => {
          const r = await api.post<{ secret: string; otpauthUrl: string }>('/auth/mfa/enroll', { userId });
          setSetup({ secret: r.secret, qr: await QRCode.toDataURL(r.otpauthUrl) });
          return '';
        })}>Set up authenticator</button>
      ) : (
        <>
          <img src={setup.qr} alt="Authenticator QR code" className="mx-auto w-48 rounded-2xl" />
          <p className="break-all text-center text-sm">{setup.secret}</p>
        </>
      )}
      <input className={field} inputMode="numeric" maxLength={6} placeholder="6-digit code" value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      <button className={primary} disabled={busy || code.length !== 6} onClick={() => run(async () => {
        await api.post(setup ? '/auth/mfa/confirm' : '/auth/mfa/disable', { userId, code });
        const on = !!setup; setSetup(null); setCode('');
        return on ? 'Two-factor is on.' : 'Two-factor is off.';
      })}>{setup ? 'Turn on' : 'Turn off 2FA'}</button>

      <h2 className="pt-6 text-lg font-bold text-red-500">Delete account</h2>
      <input className={field} placeholder="Type DELETE" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
      <button className="w-full rounded-2xl border border-red-500 py-4 font-semibold text-red-500 disabled:opacity-40"
        disabled={busy || confirmText !== 'DELETE'} onClick={() => run(async () => {
          await api.post('/auth/account/request-deletion', { userId });
          return 'Deletion requested.';
        })}>Request deletion</button>
      {note && <p role="status" className="text-sm">{note}</p>}
    </div>
  );
}
