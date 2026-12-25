import { TransactionPinFlow } from '../../../shared/components/TransactionPinFlow';

interface ChangePinFlowProps {
  onBack: () => void;
}

/** Security Center entry point for the shared transaction PIN flow. */
export function ChangePinFlow({ onBack }: ChangePinFlowProps) {
  return <TransactionPinFlow onBack={onBack} />;
}
