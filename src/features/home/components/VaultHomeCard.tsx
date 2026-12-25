import { ShieldAlert } from 'lucide-react';

export function VaultHomeCard() {
  return (
    <div className="px-5 mb-5">
      <div
        className="w-full rounded-[20px] p-4 text-left"
        style={{ background: 'var(--card)', border: '1px solid var(--border)', opacity: 0.72 }}
        aria-disabled="true"
      >
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <ShieldAlert size={14} style={{ color: 'var(--muted-foreground)' }} />
            <span style={{ color: 'var(--muted-foreground)', fontSize: 12, fontWeight: 600 }}>
              Dollar Vault
            </span>
          </div>
          <span
            className="rounded-full px-2 py-1"
            style={{ background: 'var(--muted)', color: 'var(--muted-foreground)', fontSize: 10, fontWeight: 700 }}
          >
            Unavailable
          </span>
        </div>
        <p style={{ color: 'var(--foreground)', fontSize: 13, fontWeight: 650 }}>
          Vault service is not available yet
        </p>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 12, marginTop: 4 }}>
          This feature will appear when the live backend is ready.
        </p>
      </div>
    </div>
  );
}
