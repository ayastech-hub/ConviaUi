import { useState } from 'react';
import { SecurityMenu } from '../components/SecurityMenu';
import { ChangePinFlow } from '../components/ChangePinFlow';
import { ChangePasswordFlow } from '../components/ChangePasswordFlow';
import { ActiveSessionsView } from '../components/ActiveSessionsView';
import { AddressWhitelistView } from '../components/AddressWhitelistView';
import type { SecurityStep } from '../components/types';

interface SecurityScreenProps {
  goBack: () => void;
}

/**
 * Security Center. Seed / recovery-phrase reveal is intentionally not offered:
 * this is custodial app-controlled balances; exporting keys lets users drain
 * on-chain funds while the ledger still shows spendable balance.
 */
export function SecurityScreen({ goBack }: SecurityScreenProps) {
  const [step, setStep] = useState<SecurityStep>('menu');

  if (step === 'pin') {
    return <ChangePinFlow onBack={() => setStep('menu')} />;
  }
  if (step === 'password') {
    return <ChangePasswordFlow onBack={() => setStep('menu')} />;
  }
  if (step === 'devices') {
    return <ActiveSessionsView onBack={() => setStep('menu')} />;
  }
  if (step === 'whitelist') {
    return (
      <AddressWhitelistView onBack={() => setStep('menu')} />
    );
  }

  return (
    <SecurityMenu
      goBack={goBack}
      onNavigate={setStep}
    />
  );
}
