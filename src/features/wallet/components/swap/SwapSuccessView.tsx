import { motion } from 'motion/react';
import { Check, ArrowDown, Clock3 } from 'lucide-react';
import { AssetIcon } from '../../../../shared/components/AssetIcon';
import { formatAmount, formatRate } from './utils';

export type SwapSettlement = {
  fromSymbol: string;
  toSymbol: string;
  amountIn: number;
  amountOut: number;
  rate: number;
  fee: number;
  feeBps: number;
  feeAsset: string;
  status?: 'completed' | 'processing' | 'unknown';
};

interface SwapSuccessViewProps {
  settlement: SwapSettlement;
  onSwapAgain: () => void;
  onDone: () => void;
}

/** Success — fixed footer so Done stays visible on mobile. */
export function SwapSuccessView({ settlement, onSwapAgain, onDone }: SwapSuccessViewProps) {
  const { fromSymbol, toSymbol, amountIn, amountOut, rate } = settlement;
  const status = settlement.status || 'completed';
  const completed = status === 'completed';
  const rateLabel = completed && rate > 0 ? `1 ${fromSymbol} = ${formatRate(rate)} ${toSymbol}` : null;

  return (
    <div
      className="flex flex-col h-full min-h-0 overflow-hidden"
      style={{ background: 'var(--background)' }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-6 pb-4">
        <div className="flex flex-col items-center text-center max-w-sm mx-auto">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 280, damping: 20 }}
            className="w-14 h-14 rounded-full mb-4 flex items-center justify-center"
            style={{
              background: completed ? 'color-mix(in oklab, var(--positive) 16%, var(--card))' : 'var(--muted)',
              border: completed ? '1px solid color-mix(in oklab, var(--positive) 35%, var(--border))' : '1px solid var(--border)',
            }}
          >
            {completed ? <Check size={26} strokeWidth={2.5} style={{ color: 'var(--positive)' }} /> : <Clock3 size={26} style={{ color: 'var(--muted-foreground)' }} />}
          </motion.div>

          <p
            style={{
              color: 'var(--muted-foreground)',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {completed ? 'Swap complete' : status === 'processing' ? 'Swap processing' : 'Swap status unknown'}
          </p>
          <p
            className="tabular-nums mt-2"
            style={{ color: 'var(--foreground)', fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}
          >
            {completed ? `+${formatAmount(amountOut, toSymbol)} ${toSymbol}` : 'Check transaction history'}
          </p>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 13, marginTop: 6 }}>
            {completed ? 'In your wallet now' : status === 'processing' ? 'The swap is awaiting confirmation.' : 'We could not confirm the final result. Do not submit another swap.'}
          </p>

          <div
            className="w-full mt-6 rounded-[22px] overflow-hidden text-left"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <AssetIcon symbol={fromSymbol} size={28} />
                <span style={{ color: 'var(--muted-foreground)', fontSize: 13, fontWeight: 600 }}>
                  {completed ? 'You sent' : 'Requested'}
                </span>
              </div>
              <span className="tabular-nums" style={{ color: 'var(--foreground)', fontWeight: 700, fontSize: 14 }}>
                {formatAmount(amountIn, fromSymbol)} {fromSymbol}
              </span>
            </div>
            {completed && <div className="flex justify-center" style={{ color: 'var(--muted-foreground)' }}><ArrowDown size={14} /></div>}
            <div className="flex items-center justify-between px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <AssetIcon symbol={toSymbol} size={28} />
                <span style={{ color: 'var(--muted-foreground)', fontSize: 13, fontWeight: 600 }}>
                  You got
                </span>
              </div>
              <span className="tabular-nums" style={{ color: completed ? 'var(--positive)' : 'var(--foreground)', fontWeight: 800, fontSize: 14 }}>
                {completed ? `${formatAmount(amountOut, toSymbol)} ${toSymbol}` : 'Not confirmed'}
              </span>
            </div>
            {rateLabel && (
              <div
                className="px-4 py-3 flex justify-between items-center"
                style={{ borderTop: '1px solid var(--border)' }}
              >
                <span style={{ color: 'var(--muted-foreground)', fontSize: 12 }}>Rate</span>
                <span className="tabular-nums" style={{ color: 'var(--foreground)', fontSize: 12, fontWeight: 600 }}>
                  {rateLabel}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className="shrink-0 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-2.5"
        style={{
          background: 'var(--background)',
          borderTop: '1px solid var(--border)',
        }}
      >
        <button
          type="button"
          onClick={onDone}
          className="w-full h-12 rounded-full font-semibold text-[15px]"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground, #fff)' }}
        >
          Done
        </button>
        {completed && <button
          type="button"
          onClick={onSwapAgain}
          className="w-full h-11 rounded-full font-semibold text-[14px]"
          style={{
            background: 'transparent',
            color: 'var(--foreground)',
            border: '1px solid var(--border)',
          }}
        >
          Swap again
        </button>}
      </div>
    </div>
  );
}
