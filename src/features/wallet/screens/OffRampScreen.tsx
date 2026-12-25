import { fetchFiatLimits, limitFor } from '../../../shared/api/fiatLimits';
import { useState, useEffect, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import { type Screen, type Asset } from '../../../shared/data/mockData';
import { useCurrency } from '../../../shared/context/CurrencyContext';
import * as banksApi from '../../../shared/api/banks';
import type { BankAccount } from '../../../shared/api/banks';
import { OffRampFormStep } from '../components/offramp/OffRampFormStep';
import {
  OffRampReviewStep,
  OffRampProcessingStep,
  OffRampDoneStep,
} from '../components/offramp/OffRampStatusSteps';
import { useAuth } from '../../../shared/context/AuthContext';
import { useAccountGates } from '../../../shared/hooks/useAccountGates';
import { GateHint } from '../../../shared/components/AccountStatusBanners';
import {
  AccountSetupGate,
  useShouldGateAccount,
} from '../../../shared/components/AccountSetupGate';
import { queryClient, queryKeys } from '../../../shared/query/queryClient';
import { useKycStatus } from '../../../shared/hooks/useKycStatus';
import * as fiatApi from '../../../shared/api/fiat';
import { FeatureAlert, mapApiCodeToReason } from '../../../shared/components/FeatureAlert';
import { useWalletAssets } from '../../../shared/hooks/useWalletAssets';
import { PageTop } from '../../../shared/components/PageTop';
import { BackButton } from '../../../shared/components/BackButton';
import { PageHeader } from '../../../shared/components/PageHeader';
import { ensureTransactionPin } from '../../../shared/security/ensureTransactionPin';
import { SetTransactionPinSheet } from '../../../shared/components/SetTransactionPinSheet';
import { EnterPinFullScreen } from '../../../shared/components/PinFullScreen';
import { ApiError } from '../../../shared/api/types';
import { useMyProfile } from '../../../shared/hooks/useMyProfile';
import { COUNTRY_TO_FIAT } from '../../../shared/lib/countryFiat';
import { newIdempotencyKey } from '../../../shared/api/client';

interface OffRampScreenProps {
  goBack: () => void;
  navigate?: (s: Screen) => void;
  presetSymbol?: string;
}

type Step = 'form' | 'review' | 'pin' | 'processing' | 'done';

function friendlyOfframpError(code: string, raw: string): string {
  const c = (code || '').toLowerCase();
  const m = (raw || '').toLowerCase();
  if (c.includes('pin') || m.includes('pin')) return 'Incorrect PIN. Please try again.';
  if (c.includes('insufficient') || m.includes('insufficient')) {
    return 'Insufficient balance for this sell.';
  }
  if (c.includes('kyc')) return 'Complete identity verification to sell.';
  if (c.includes('bank') || m.includes('account')) return 'Check your payout bank account and try again.';
  if (raw && raw.length < 100 && !raw.includes('{')) return raw;
  return 'Could not complete sell. Please try again.';
}

export function OffRampScreen({ goBack, navigate, presetSymbol }: OffRampScreenProps) {
  const { assets: cryptoAssets, loading: assetsLoading } = useWalletAssets();
  const { currency, format } = useCurrency();
  const { userId } = useAuth();
  const gates = useAccountGates();
  const blockArrival = useShouldGateAccount('offramp');
  const { isApproved } = useKycStatus();
  const { profile } = useMyProfile();

  const [showSetPin, setShowSetPin] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [apiError, setApiError] = useState<{ code?: string; message?: string } | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bankAccountsError, setBankAccountsError] = useState<string | null>(null);
  const [eligibility, setEligibility] = useState<{
    canOfframp?: boolean;
    kycStatus?: string;
    action?: string;
  } | null>(null);

  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(
    () => cryptoAssets.find((asset) => asset.symbol === 'USDT') || cryptoAssets[0] || null,
  );
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [limits, setLimits] = useState<Awaited<ReturnType<typeof fetchFiatLimits>> | null>(null);
  const [limitsLoading, setLimitsLoading] = useState(true);
  const [limitsError, setLimitsError] = useState<string | null>(null);
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof fiatApi.localOfframpQuote>> | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{
    status: 'completed' | 'processing' | 'manual_review' | 'failed' | 'reversed' | 'unknown';
    fiatAmount: number;
    withdrawalId?: string;
    reference?: string;
    message?: string;
  } | null>(null);
  const offrampIdempotencyRef = useRef<string | null>(null);

  useEffect(() => {
    setLimitsLoading(true);
    setLimitsError(null);
    void fetchFiatLimits()
      .then(setLimits)
      .catch(() => {
        setLimits(null);
        setLimitsError('Fiat limits are unavailable. Selling is disabled until Convia can verify the current limits.');
      })
      .finally(() => setLimitsLoading(false));
  }, []);
  const [step, setStep] = useState<Step>('form');
  const [showTokenDropdown, setShowTokenDropdown] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);

  useEffect(() => {
    if (!userId) {
      setBankAccounts([]);
      return;
    }
    setBankAccountsError(null);
    banksApi
      .listBankAccounts(userId)
      .then((list) => setBankAccounts(Array.isArray(list) ? list : []))
      .catch(() => { setBankAccounts([]); setBankAccountsError('Could not load saved bank accounts. Try again before selling.'); });
    fiatApi.offrampEligibility(userId).then(setEligibility).catch(() => setEligibility(null));
  }, [userId]);

  useEffect(() => {
    if (bankAccounts.length && !selectedAccountId) setSelectedAccountId(bankAccounts[0].id);
  }, [bankAccounts, selectedAccountId]);

  useEffect(() => {
    if (!presetSymbol || !cryptoAssets.length) return;
    const hit = cryptoAssets.find((a) => a.symbol.toUpperCase() === presetSymbol.toUpperCase());
    if (hit) setSelectedAsset(hit);
  }, [presetSymbol, cryptoAssets]);

  useEffect(() => {
    if (!cryptoAssets.length) {
      setSelectedAsset(null);
      return;
    }
    const still = cryptoAssets.find((asset) => asset.symbol === selectedAsset?.symbol);
    setSelectedAsset(still || cryptoAssets.find((asset) => asset.symbol === 'USDT') || cryptoAssets[0]);
  }, [cryptoAssets]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sell always settles in the user's *country* fiat — never the display/picker currency (e.g. USD).
  const countryCode = (profile?.country || gates.country || '').toString().toUpperCase().slice(0, 2);
  const payCode = COUNTRY_TO_FIAT[countryCode] || '';
  const FIAT_META: Record<string, { symbol: string; name: string; flag: string }> = {
    NGN: { symbol: '₦', name: 'Nigerian Naira', flag: '🇳🇬' },
    GHS: { symbol: 'GH₵', name: 'Ghanaian Cedi', flag: '🇬🇭' },
    KES: { symbol: 'KSh', name: 'Kenyan Shilling', flag: '🇰🇪' },
    ZAR: { symbol: 'R', name: 'South African Rand', flag: '🇿🇦' },
    UGX: { symbol: 'USh', name: 'Ugandan Shilling', flag: '🇺🇬' },
  };
  const meta = FIAT_META[payCode] || { symbol: payCode, name: payCode, flag: '' };
  const FLAG_BY_COUNTRY: Record<string, string> = {
    NG: '🇳🇬', GH: '🇬🇭', KE: '🇰🇪', ZA: '🇿🇦', UG: '🇺🇬', TZ: '🇹🇿', EG: '🇪🇬',
  };
  const countryFlag = FLAG_BY_COUNTRY[countryCode] || meta.flag;
  const payoutCurrency = {
    code: payCode,
    name: meta.name,
    symbol: meta.symbol,
    rate: Number(quote?.rate.effectiveRate) || 0,
    flag: countryFlag,
  };

  const limitRow = limitFor(limits, payCode);
  const offrampMin = limitRow?.offrampMin ?? null;
  const fee = Number(quote?.feeAmount || 0);
  const youGet = Number(quote?.localAmount || 0);
  const belowOfframpMin = offrampMin !== null && youGet > 0 && youGet < offrampMin;
  const selectedAccount = bankAccounts.find((a) => a.id === selectedAccountId);
  const effectiveRate = Number(quote?.rate.effectiveRate || 0);
  const rateLabel = selectedAsset && effectiveRate > 0
    ? `1 ${selectedAsset.symbol} ≈ ${meta.symbol}${effectiveRate.toLocaleString(undefined, { maximumFractionDigits: 4 })}`
    : undefined;

  useEffect(() => {
    setQuote(null);
    setQuoteError(null);
    if (payCode && limits && offrampMin === null) {
      setQuoteError('Convia did not return a sell limit for this currency. Selling is unavailable until the limit is configured.');
      setQuoteLoading(false);
      return;
    }
    if (!userId || !selectedAsset || !payCode || !amount || !(Number(amount) > 0) || !limits || offrampMin === null || Number(amount) > Number(selectedAsset.balance)) {
      setQuoteLoading(false);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    const timer = window.setTimeout(() => {
      void fiatApi.localOfframpQuote({
        asset: selectedAsset.symbol,
        amount: String(amount),
        fiatCurrency: payCode,
        userId,
      }).then((result) => {
        if (!cancelled) setQuote(result);
      }).catch((err) => {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(err instanceof ApiError ? err.body.message || err.message : 'Could not load a live sell quote.');
        }
      }).finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [userId, selectedAsset?.symbol, selectedAsset?.balance, amount, payCode, limits, offrampMin]);

  const goBackStep = () => {
    if (step === 'form') goBack();
    else if (step === 'review') setStep('form');
    else if (step === 'pin') setStep('review');
    else if (step === 'done') goBack();
  };

  const openPinStep = async () => {
    setApiError(null);
    setPinError(null);
    if (!userId) {
      setApiError({ message: 'Sign in to sell' });
      return;
    }
    if (!selectedAsset || !payCode || !limits || !limitRow) {
      setApiError({ message: limitsError || 'Your country and current fiat limits must be verified before selling.' });
      return;
    }
    if (!quote || Date.parse(quote.expiresAt) <= Date.now()) {
      setQuoteError('Your sell quote is missing or expired. Change the amount to request a fresh quote.');
      setStep('form');
      return;
    }
    if (!gates.canOfframp) return;
    if (belowOfframpMin) {
      setApiError({
        message: `Minimum sell payout is ${(offrampMin ?? 0).toLocaleString()} ${payCode}`,
      });
      return;
    }
    const pinGate = await ensureTransactionPin(userId);
    if (!pinGate.ok) {
      if (pinGate.hasPin === false) {
        setShowSetPin(true);
        return;
      }
      setApiError({ code: 'pin_not_set', message: pinGate.message });
      return;
    }
    setStep('pin');
  };

  const submitOfframp = async (pin: string) => {
    if (!userId || !selectedAccountId || !selectedAsset || !quote?.quoteId || submitting) return;
    setSubmitting(true);
    setPinError(null);
    setApiError(null);
    setStep('processing');
    try {
      offrampIdempotencyRef.current ||= newIdempotencyKey();
      const result = await fiatApi.localOfframp({
        userId,
        asset: selectedAsset.symbol,
        amount: String(amount),
        fiatCurrency: payCode,
        bankAccountId: selectedAccountId,
        pin,
        quoteId: quote.quoteId,
        idempotencyKey: offrampIdempotencyRef.current,
      });
      const rawStatus = String(result.status || result.payout?.status || '').toLowerCase();
      const status: NonNullable<typeof outcome>['status'] =
        rawStatus === 'completed' ? 'completed'
          : rawStatus === 'failed' ? 'failed'
            : rawStatus === 'reversed' ? 'reversed'
              : rawStatus === 'manual_review' ? 'manual_review'
                : ['pending', 'processing', 'queued'].includes(rawStatus) ? 'processing'
                  : 'unknown';
      setOutcome({
        status,
        fiatAmount: Number(result.fiatAmount ?? quote.localAmount) || 0,
        withdrawalId: result.withdrawalId,
        reference: result.reference || result.payout?.reference,
        message: result.message || result.payout?.failureReason,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
      setStep('done');
    } catch (err: unknown) {
      let code = 'unknown_error';
      let raw = 'Transaction failed';
      if (err instanceof ApiError) {
        code = String(err.code || err.body?.code || 'error');
        raw = String(err.body?.message || err.message || raw);
      } else if (err && typeof err === 'object') {
        const e = err as { code?: string; message?: string; body?: { message?: string } };
        code = String(e.code || 'error');
        raw = String(e.body?.message || e.message || raw);
      }
      const msg = friendlyOfframpError(code, raw);
      if (/pin/i.test(code + raw)) {
        setPinError(msg);
        setStep('pin');
      } else if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        offrampIdempotencyRef.current = null;
        setApiError({ code, message: msg });
        if (code === 'quote_stale' || code === 'invalid_quote') {
          setQuote(null);
          setQuoteError('The sell quote expired or changed. Get a new quote before continuing.');
          setStep('form');
        } else {
          setStep('review');
        }
      } else {
        setOutcome({
          status: 'unknown',
          fiatAmount: Number(quote?.localAmount || 0),
          message: 'We could not confirm the payout status. Do not submit another sell. Check History or contact support.',
        });
        void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
        setStep('done');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!selectedAsset) {
    return (
      <div className="flex flex-col h-full items-center justify-center px-6 text-center" style={{ background: 'var(--background)' }}>
        <PageTop />
        <p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{assetsLoading ? 'Loading supported assets…' : 'No supported assets are available for selling right now.'}</p>
        <button type="button" onClick={goBack} className="mt-5 h-11 px-6 rounded-full font-semibold" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>Back</button>
      </div>
    );
  }

  if (step === 'pin') {
    return (
      <>
        <EnterPinFullScreen
          open
          title="Confirm sell"
          subtitle={`Enter your 6-digit PIN to sell ${amount} ${selectedAsset.symbol}`}
          error={pinError}
          busy={submitting}
          onSubmit={(digits) => void submitOfframp(digits)}
          onCancel={() => {
            setStep('review');
            setPinError(null);
          }}
        />
        {userId && (
          <SetTransactionPinSheet
            open={showSetPin}
            userId={userId}
            onClose={() => setShowSetPin(false)}
            onComplete={() => {
              setShowSetPin(false);
              setStep('pin');
            }}
          />
        )}
      </>
    );
  }

  if (blockArrival && step === 'form') {
    return (
      <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
        <PageTop />
        <PageHeader title="Sell crypto" leading={<BackButton onClick={goBack} />} className="mb-2" />
        <AccountSetupGate
          mode="offramp"
          onSetup={() => navigate?.('account-setup')}
          onBack={goBack}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
      <PageTop />
      {step !== 'processing' && step !== 'done' && (
        <div className="px-5 pt-2">
          <GateHint mode="offramp" />
          {apiError && (
            <FeatureAlert
              reason={mapApiCodeToReason(apiError.code)}
              message={apiError.message}
              detail={apiError.code}
            />
          )}
          {!payCode && <FeatureAlert reason="generic" message="Your account country is missing or not supported for local sell payouts. Complete your profile before selling." />}
          {limitsError && <FeatureAlert reason="generic" message={limitsError} />}
          {bankAccountsError && <FeatureAlert reason="generic" message={bankAccountsError} />}

          {eligibility?.action === 'add_payment_details' && (
            <FeatureAlert
              reason="generic"
              message="Add a bank account before selling crypto to fiat."
              onAction={() => navigate?.('payment-methods')}
              actionLabel="Add bank"
            />
          )}
        </div>
      )}

      {step !== 'processing' && step !== 'done' && (
        <PageHeader
          title={step === 'review' ? 'Review' : 'Sell crypto'}
          leading={<BackButton onClick={goBackStep} />}
          className="mb-1"
        />
      )}

      <div className={`flex-1 ${step === 'form' ? 'overflow-y-auto px-5' : 'flex flex-col min-h-0'}`}>
        <AnimatePresence mode="wait">
          {step === 'form' && (
            <OffRampFormStep
              minLocal={offrampMin ?? 0}
              minLocalSymbol={payoutCurrency.symbol}
              currency={payoutCurrency}
              format={format}
              stablecoins={cryptoAssets}
              selectedAsset={selectedAsset}
              setSelectedAsset={setSelectedAsset}
              showTokenDropdown={showTokenDropdown}
              setShowTokenDropdown={setShowTokenDropdown}
              amount={amount}
              setAmount={setAmount}
              compatibleAccounts={bankAccounts}
              selectedAccountId={selectedAccountId}
              setSelectedAccountId={setSelectedAccountId}
              selectedAccount={selectedAccount}
              showAccountDropdown={showAccountDropdown}
              setShowAccountDropdown={setShowAccountDropdown}
              onAddAccount={() => navigate?.('payment-methods')}
              fee={fee}
              youGet={youGet}
              quoteReady={Boolean(quote && Date.parse(quote.expiresAt) > Date.now())}
              quoteLoading={quoteLoading || limitsLoading}
              quoteError={quoteError || (limitsLoading ? 'Loading fiat limits…' : limitsError)}
              onPreview={() => {
                if (!gates.canOfframp || !quote || Date.parse(quote.expiresAt) <= Date.now()) return;
    if (belowOfframpMin) {
      setApiError({
        message: `Minimum sell payout is ${offrampMin.toLocaleString()} ${payCode}`,
      });
      return;
    }
                if (Number(amount) > 0 && selectedAccountId && !belowOfframpMin) {
                  setApiError(null);
                  setStep('review');
                }
              }}
            />
          )}

          {step === 'review' && (
            <OffRampReviewStep
              currency={payoutCurrency}
              amount={amount}
              selectedAsset={selectedAsset}
              youGet={youGet}
              selectedAccount={selectedAccount}
              rateLabel={rateLabel}
              countryFlag={countryFlag}
              onConfirm={() => void openPinStep()}
              onBack={() => setStep('form')}
            />
          )}

          {step === 'processing' && (
            <OffRampProcessingStep
              amount={amount}
              symbol={selectedAsset.symbol}
              currency={payoutCurrency}
              youGet={youGet}
            />
          )}

          {step === 'done' && (
            <OffRampDoneStep
              currency={payoutCurrency}
              youGet={outcome?.fiatAmount ?? youGet}
              bankName={selectedAccount?.bankName}
              amount={amount}
              symbol={selectedAsset.symbol}
              countryFlag={countryFlag}
              status={outcome?.status || 'unknown'}
              message={outcome?.message}
              withdrawalId={outcome?.withdrawalId}
              reference={outcome?.reference}
              onDone={goBack}
            />
          )}
        </AnimatePresence>
      </div>

      {userId && (
        <SetTransactionPinSheet
          open={showSetPin}
          userId={userId}
          onClose={() => setShowSetPin(false)}
          onComplete={() => {
            setShowSetPin(false);
            if (step === 'review' || step === 'form') setStep('pin');
          }}
        />
      )}
    </div>
  );
}
