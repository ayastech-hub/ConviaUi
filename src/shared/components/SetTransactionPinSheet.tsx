import { TransactionPinFlow } from './TransactionPinFlow';

/** Compatibility entry point used by money flows; delegates to the shared PIN flow. */
export function SetTransactionPinSheet(props: {
  open: boolean;
  userId: string;
  onClose: () => void;
  onComplete: () => void;
  title?: string;
}) {
  if (!props.open) return null;
  return (
    <TransactionPinFlow
      userId={props.userId}
      onBack={props.onClose}
      onComplete={props.onComplete}
    />
  );
}
