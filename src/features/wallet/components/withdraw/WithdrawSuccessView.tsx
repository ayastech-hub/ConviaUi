import { motion } from 'motion/react';
import { CheckCircle2, Receipt, Clock3, XCircle } from 'lucide-react';
import type { Transaction } from '../../../../shared/data/mockData';
import { TransactionReceipt } from '../../../../shared/components/TransactionReceipt';
import { PageTop } from '../../../../shared/components/PageTop';
import { useLanguage } from '../../../../shared/context/LanguageContext';

interface WithdrawSuccessViewProps {
  amount: string;
  symbol: string;
  address: string;
  chain: string;
  receiptTx: Transaction | null;
  showReceipt: boolean;
  onShowReceipt: () => void;
  onCloseReceipt: () => void;
  onDone: () => void;
}

/** Confirmation view shown after a withdrawal is submitted. */
export function WithdrawSuccessView({
  amount, symbol, address, chain, receiptTx, showReceipt, onShowReceipt, onCloseReceipt, onDone,
}: WithdrawSuccessViewProps) {
  const { t } = useLanguage();
  const completed = receiptTx?.status === 'confirmed';
  const failed = receiptTx?.status === 'failed';
  const reversed = receiptTx?.status === 'reversed';
  const unknown = receiptTx?.status === 'unknown';
  const processing = receiptTx?.status === 'processing' || receiptTx?.status === 'pending';
  const isTransfer = receiptTx?.type === 'send';
  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
      <PageTop />
      <div className="flex-1 flex flex-col items-center justify-center px-5">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center w-full">
        <div className="w-24 h-24 rounded-full mx-auto mb-6 flex items-center justify-center" style={{ background: 'var(--muted)' }}>
          {completed ? <CheckCircle2 size={52} style={{ color: 'var(--positive)' }} /> : failed ? <XCircle size={52} style={{ color: 'var(--destructive)' }} /> : <Clock3 size={52} style={{ color: reversed ? 'var(--warning)' : 'var(--muted-foreground)' }} />}
        </div>
        <h2 style={{ color: 'var(--foreground)', fontWeight: 800, marginBottom: 8, fontSize: 22 }}>{completed ? (isTransfer ? 'Transfer completed' : t('withdraw.submitted')) : failed ? (isTransfer ? 'Transfer failed' : 'Withdrawal failed') : reversed ? (isTransfer ? 'Transfer reversed' : 'Withdrawal reversed') : unknown ? (isTransfer ? 'Transfer status unknown' : 'Withdrawal status unknown') : processing ? (isTransfer ? 'Transfer processing' : 'Withdrawal processing') : (isTransfer ? 'Transfer submitted' : 'Withdrawal submitted')}</h2>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 14, marginBottom: 4 }}>{amount} {symbol} · {chain}</p>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 12, fontFamily: 'monospace', marginBottom: 4 }}>
          {address.length > 24 ? `${address.slice(0, 14)}…${address.slice(-8)}` : address}
        </p>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 12, marginBottom: 28 }}>
          {completed ? (isTransfer ? 'The transfer has been confirmed.' : 'The withdrawal has been confirmed.') : failed ? 'The request could not be completed. Check your transaction history for details.' : reversed ? (isTransfer ? 'The backend reports that this transfer was reversed. Check your balance and transaction history.' : 'The backend reports that this withdrawal was reversed. Check your balance and transaction history.') : unknown ? (isTransfer ? 'We could not confirm the final status. Do not submit another transfer; check History before taking further action.' : 'We could not confirm the final status. Do not submit another withdrawal; check History before taking further action.') : (isTransfer ? 'Your transfer is processing. Check History for the latest status.' : 'Processing on-chain. You will be notified when it completes.')}
        </p>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onShowReceipt}
          className="w-full py-3.5 rounded-[16px] flex items-center justify-center gap-2 mb-3"
          style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', fontWeight: 600, fontSize: 15 }}
        >
          <Receipt size={18} style={{ color: 'var(--foreground)' }} />
          View Receipt
        </motion.button>
        <motion.button whileTap={{ scale: 0.97 }} onClick={onDone} className="w-full py-3.5 rounded-[16px] text-white" style={{ background: 'var(--primary)', fontWeight: 700, fontSize: 15 }}>
          Done
        </motion.button>
      </motion.div>
      </div>
      <TransactionReceipt tx={receiptTx} open={showReceipt} onClose={onCloseReceipt} />
    </div>
  );
}
