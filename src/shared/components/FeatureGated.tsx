import type { ReactNode } from 'react';
import { useFeatureGates, SCREEN_FEATURE } from '../hooks/useFeatureGates';
import { FeatureGatePage } from './FeatureGatePage';
import { LoadingState } from './LoadingState';

const LABELS: Record<string, string> = {
  swap: 'Swap',
  onramp: 'Buy',
  offramp: 'Sell',
  withdraw: 'Withdraw',
  transfer: 'Send',
  airtime: 'Airtime',
  data: 'Mobile data',
  electricity: 'Electricity',
  cable: 'TV & cable',
  betting: 'Betting',
  bills: 'Bills',
};

type Props = {
  /** Screen id or feature key */
  screen: string;
  goBack: () => void;
  children: ReactNode;
};

export function FeatureGated({ screen, goBack, children }: Props) {
  const { isScreenBlocked, country, loading, policyAvailable } = useFeatureGates();
  const { blocked, reason } = isScreenBlocked(screen);
  const feat = SCREEN_FEATURE[screen] || screen;

  if (loading) return <LoadingState label="Checking service availability…" />;

  if (!policyAvailable) {
    return (
      <FeatureGatePage
        title="Availability check failed"
        featureLabel={LABELS[feat] || feat}
        reason="We couldn't verify whether this service is available for your account or region. Please try again later."
        country={country}
        goBack={goBack}
      />
    );
  }

  if (!blocked) return <>{children}</>;
  return (
    <FeatureGatePage
      featureLabel={LABELS[feat] || feat}
      reason={reason}
      country={country}
      goBack={goBack}
    />
  );
}
