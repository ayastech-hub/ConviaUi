import { ShieldAlert } from 'lucide-react';
import { PageTop } from '../../../shared/components/PageTop';
import { BackButton } from '../../../shared/components/BackButton';
import { PageShell } from '../../../shared/components/PageShell';
import { PageHeader } from '../../../shared/components/PageHeader';

interface Props {
  goBack: () => void;
}

export function VaultScreen({ goBack }: Props) {
  return (
    <PageShell scrollable={false} contentClassName="flex flex-col">
      <PageTop />
      <PageHeader title="Dollar Vault" leading={<BackButton onClick={goBack} />} />
      <div className="flex flex-1 items-center justify-center px-5 pb-12">
        <div
          className="w-full max-w-md rounded-[24px] p-6 text-center"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}
          >
            <ShieldAlert size={25} style={{ color: 'var(--muted-foreground)' }} />
          </div>
          <h2 style={{ color: 'var(--foreground)', fontWeight: 750, fontSize: 18 }}>
            Vault unavailable
          </h2>
          <p className="mt-2" style={{ color: 'var(--muted-foreground)', fontSize: 13, lineHeight: 1.55 }}>
            The Vault backend endpoints are not deployed yet. Balances, activity, quotes, and transfers are hidden until the real service is available.
          </p>
          <p className="mt-3" style={{ color: 'var(--muted-foreground)', fontSize: 12, lineHeight: 1.5 }}>
            No demo balance or simulated transaction will be shown here.
          </p>
        </div>
      </div>
    </PageShell>
  );
}
