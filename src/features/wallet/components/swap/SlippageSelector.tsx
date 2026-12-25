import { motion, AnimatePresence } from 'motion/react';
import { Settings2, ChevronDown, Shield } from 'lucide-react';
import { PRESET_SLIPPAGE } from './utils';
import { FilterChip } from '../../../../shared/components/FilterChip';
import { Input } from '../../../../shared/components/ui/input';

interface SlippageSelectorProps {
  open: boolean;
  onToggle: () => void;
  effectiveSlippage: string;
  slippage: string;
  customSlippage: string;
  onSetPreset: (v: string) => void;
  onSetCustom: (v: string) => void;
}

/** Collapsible "Slippage tolerance" card with preset buttons and a custom % input. */
export function SlippageSelector({ open, onToggle, effectiveSlippage, slippage, customSlippage, onSetPreset, onSetCustom }: SlippageSelectorProps) {
  return (
    <motion.div className="rounded-[16px] mb-3 overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls="slippage-options" className="w-full flex items-center justify-between px-3.5 py-3">
        <div className="flex items-center gap-2">
          <Settings2 size={14} style={{ color: 'var(--muted-foreground)' }} />
          <span style={{ color: 'var(--muted-foreground)', fontSize: 12, fontWeight: 600 }}>Slippage tolerance</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span style={{ color: 'var(--foreground)', fontSize: 13, fontWeight: 700 }}>{effectiveSlippage}</span>
          <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={14} style={{ color: 'var(--muted-foreground)' }} />
          </motion.div>
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} id="slippage-options" className="overflow-hidden">
            <div className="px-3.5 pb-3.5 pt-1" style={{ borderTop: '1px solid var(--border)' }}>
              <div className="flex gap-2 mt-3">
                {PRESET_SLIPPAGE.map((v) => (
                  <FilterChip
                    key={v}
                    selected={!customSlippage && slippage === v}
                    onClick={() => onSetPreset(v)}
                    className="min-w-0 flex-1 rounded-[10px] px-2"
                  >
                    {v}
                  </FilterChip>
                ))}
                <div className="flex min-w-0 flex-1 items-center rounded-[10px] border border-border bg-muted px-2.5">
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder="Custom"
                    aria-label="Custom slippage percentage"
                    value={customSlippage}
                    onChange={(event) => onSetCustom(event.target.value)}
                    className="h-9 min-w-0 border-0 bg-transparent px-0 text-center text-xs font-bold shadow-none focus-visible:ring-0"
                  />
                  <span className="text-xs font-semibold text-muted-foreground">%</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 mt-2.5">
                <Shield size={11} style={{ color: 'var(--muted-foreground)' }} />
                <p style={{ color: 'var(--muted-foreground)', fontSize: 11 }}>Your swap reverses if price moves more than {effectiveSlippage}.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
