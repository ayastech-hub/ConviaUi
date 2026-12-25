import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import type { Asset } from '../../../../shared/data/mockData';
import { AssetIcon } from '../../../../shared/components/AssetIcon';
import { PageTop } from '../../../../shared/components/PageTop';
import { BackButton } from '../../../../shared/components/BackButton';
import { PageHeader } from '../../../../shared/components/PageHeader';
import { SearchField } from '../../../../shared/components/SearchField';

interface TokenSelectionListProps {
  assets: Asset[];
  goBack: () => void;
  onSelect: (a: Asset) => void;
}

/** Deposit token picker with search. */
export function TokenSelectionList({ assets, goBack, onSelect }: TokenSelectionListProps) {
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return assets;
    return assets.filter(
      (a) =>
        a.symbol.toLowerCase().includes(needle) ||
        a.name.toLowerCase().includes(needle),
    );
  }, [assets, q]);

  return (
    <div className="flex flex-col h-full overflow-y-auto" style={{ background: 'var(--background)' }}>
      <PageTop />
      <PageHeader
        title="Deposit"
        subtitle="Select a token to deposit"
        leading={<BackButton onClick={goBack} />}
        className="mb-4"
      />

      <div className="px-5 mb-4">
        <SearchField value={q} onChange={setQ} placeholder="Search token" label="Search tokens" />
      </div>

      <div className="px-5 pb-5">
        {filtered.map((a, i) => (
          <motion.button
            key={a.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 12) * 0.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelect(a)}
            className="flex items-center gap-3 p-4 rounded-[16px] mb-3 w-full text-left"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
          >
            <AssetIcon symbol={a.symbol} size={40} />
            <div className="flex-1">
              <p style={{ color: 'var(--foreground)', fontWeight: 700, fontSize: 15 }}>{a.symbol}</p>
              <p style={{ color: 'var(--muted-foreground)', fontSize: 12 }}>{a.name}</p>
            </div>
            <div className="text-right">
              <p style={{ color: 'var(--muted-foreground)', fontSize: 11 }}>
                {(a.chains || []).length} networks
              </p>
            </div>
            <ChevronRight size={16} style={{ color: 'var(--muted-foreground)' }} />
          </motion.button>
        ))}
        {!filtered.length && (
          <p className="py-10 text-center" style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>
            No tokens match “{q}”
          </p>
        )}
      </div>
      <div style={{ height: 60 }} />
    </div>
  );
}
