import { Sparkles } from 'lucide-react';

interface PointsCardProps {
  points: number | null;
  loading?: boolean;
}

export function PointsCard({ points, loading = false }: PointsCardProps) {
  return (
    <div className="px-5 mb-4">
      <div
        className="relative overflow-hidden rounded-[28px] px-5 py-6"
        style={{
          background:
            'linear-gradient(145deg, color-mix(in oklab, var(--primary) 10%, var(--card)) 0%, var(--card) 55%)',
          border: '1px solid var(--border)',
          boxShadow: '0 16px 40px rgba(0,0,0,0.12)',
        }}
      >
        <div className="relative flex items-center gap-2 mb-2">
          <Sparkles size={14} className="text-muted-foreground" aria-hidden="true" />
          <p className="text-xs font-semibold tracking-wide text-muted-foreground">
            POINTS BALANCE
          </p>
        </div>
        <p
          className="text-[40px] font-extrabold leading-none tracking-tight text-foreground"
          aria-live="polite"
          aria-busy={loading}
        >
          {loading ? '—' : points === null ? 'Unavailable' : Math.round(points).toLocaleString()}
        </p>
        <p className="mt-2.5 text-[13px] text-muted-foreground">
          Earn points from published tasks and referrals
        </p>
      </div>
    </div>
  );
}
