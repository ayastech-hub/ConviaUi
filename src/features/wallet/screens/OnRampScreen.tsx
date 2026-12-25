import { fetchFiatLimits, limitFor } from '../../../shared/api/fiatLimits';
import { useEffect, useRef, useState } from 'react';
import { type Asset } from '../../../shared/data/mockData';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft } from 'lucide-react';
import { useCurrency } from '../../../shared/context/CurrencyContext';
import { OnRampFormStep } from '../components/onramp/OnRampFormStep';
import { OnRampReviewStep } from '../components/onramp/OnRampReviewStep';
import { OnRampProcessingStep, OnRampDoneStep } from '../components/onramp/OnRampStatusSteps';
import { WalletFeatureBanner } from '../../../shared/components/WalletFeatureBanner';
import { FeatureAlert, mapApiCodeToReason } from '../../../shared/components/FeatureAlert';
import { GateHint } from '../../../shared/components/AccountStatusBanners';
import { useAuth } from '../../../shared/context/AuthContext';
import { useAccountGates } from '../../../shared/hooks/useAccountGates';
import { useWalletAssets } from '../../../shared/hooks/useWalletAssets';
import * as fiatApi from '../../../shared/api/fiat';
import { createCardPayment, refreshPayment, getLocalOnrampOrder, listDepositRequests } from '../../../shared/api/fiat';
import type { LocalOnrampOrder, LocalOnrampQuote } from '../../../shared/api/fiat';
import { ApiError } from '../../../shared/api/types';
import { queryClient, queryKeys } from '../../../shared/query/queryClient';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { PageTop } from '../../../shared/components/PageTop';
import { BackButton } from '../../../shared/components/BackButton';
import { PageHeader } from '../../../shared/components/PageHeader';
import { COUNTRY_TO_FIAT } from '../../../shared/lib/countryFiat';
import { useMyProfile } from '../../../shared/hooks/useMyProfile';
import { getRate } from '../../../shared/rates/fx';
import { openInlineCardCheckout } from '../../../shared/payments/inlineCheckout';
import { newIdempotencyKey } from '../../../shared/api/client';

interface OnRampScreenProps {
  goBack: () => void;
  /** Token symbol, or payment method hint: card | bank */
  presetSymbol?: string;
}

/**
 * On-ramp: bank transfer (VA in-app) or card via PaymentIntent (provider-hosted — no PAN on Convia).
 */
export function OnRampScreen({ goBack, presetSymbol }: OnRampScreenProps) {
  const methodHint =
    presetSymbol === 'card' || presetSymbol === 'bank' ? presetSymbol : undefined;
  const tokenPreset =
    methodHint ? undefined : presetSymbol;
  const { t } = useLanguage();
  const { assets: cryptoAssets, loading: assetsLoading } = useWalletAssets();
  const { userId, email: authEmail } = useAuth();
  const gates = useAccountGates();
  const { profile } = useMyProfile();
  const { currency, format } = useCurrency();

  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(
    () => cryptoAssets.find((asset) => asset.symbol === 'USDT') || cryptoAssets[0] || null,
  );
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'card'>(methodHint === 'card' ? 'card' : 'bank');
  const [cardPaymentId, setCardPaymentId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [limits, setLimits] = useState<Awaited<ReturnType<typeof fetchFiatLimits>> | null>(null);
  const [limitsLoading, setLimitsLoading] = useState(true);
  const [limitsError, setLimitsError] = useState<string | null>(null);
  const orderIdempotencyRef = useRef<string | null>(null);
  useEffect(() => {
    setLimitsLoading(true);
    setLimitsError(null);
    void fetchFiatLimits()
      .then(setLimits)
      .catch(() => {
        setLimits(null);
        setLimitsError('Fiat limits are unavailable. Buying is disabled until Convia can verify the current limits.');
      })
      .finally(() => setLimitsLoading(false));
  }, []);
  const [amountMode] = useState<'fiat' | 'usd'>('fiat'); // local fiat only for payment rails
  const [step, setStep] = useState<'form' | 'review' | 'processing' | 'done'>(
    'form',
  );
  const [showTokenDropdown, setShowTokenDropdown] = useState(false);
  const [apiError, setApiError] = useState<{ code?: string; message?: string } | null>(null);
  const [quote, setQuote] = useState<LocalOnrampQuote | null>(null);
  const [order, setOrder] = useState<LocalOnrampOrder | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingPaid, setCheckingPaid] = useState(false);
  const [cardConfirming, setCardConfirming] = useState(false);
  const [paidToast, setPaidToast] = useState<string | null>(null);
  const [paymentOutcome, setPaymentOutcome] = useState<'completed' | 'processing' | 'failed' | 'unknown'>('processing');

  useEffect(() => {
    if (!cryptoAssets.length) {
      setSelectedAsset(null);
      return;
    }
    const current = cryptoAssets.find((asset) => asset.symbol === selectedAsset?.symbol);
    setSelectedAsset(current || cryptoAssets.find((asset) => asset.symbol === 'USDT') || cryptoAssets[0]);
  }, [cryptoAssets]);

  useEffect(() => {
    if (!tokenPreset || !cryptoAssets.length) return;
    const hit = cryptoAssets.find((asset) => asset.symbol.toUpperCase() === tokenPreset.toUpperCase());
    if (hit && selectedAsset?.symbol !== hit.symbol) setSelectedAsset(hit);
  }, [tokenPreset, cryptoAssets]);

  // The pay rail must match the verified account country; never guess a default currency.
  const countryCode = String(profile?.country || gates.country || '').toUpperCase().slice(0, 2);
  const payCurrency = COUNTRY_TO_FIAT[countryCode] || '';
  const fiatCurrency = payCurrency;
  const localPerUsd = getRate(payCurrency);
  const effectiveFiatAmount = (() => {
    const n = Number(amount);
    if (!(n > 0)) return '';
    if (amountMode === 'usd') {
      if (!(localPerUsd > 0)) return '';
      return String(Number((n * localPerUsd).toFixed(2)));
    }
    return amount.trim();
  })();
  const fiatAmount = effectiveFiatAmount;
  const FIAT_META: Record<string, { symbol: string; name: string }> = {
    NGN: { symbol: '₦', name: 'Nigerian Naira' },
    GHS: { symbol: 'GH₵', name: 'Ghanaian Cedi' },
    KES: { symbol: 'KSh', name: 'Kenyan Shilling' },
    ZAR: { symbol: 'R', name: 'South African Rand' },
    UGX: { symbol: 'USh', name: 'Ugandan Shilling' },
  };
  const payCurrencyDisplay = {
    code: payCurrency,
    name: FIAT_META[payCurrency]?.name || payCurrency,
    symbol: FIAT_META[payCurrency]?.symbol || payCurrency,
    rate: localPerUsd,
    flag: countryCode,
  };

  const onrampLimit = limitFor(limits, fiatCurrency);
  const onrampMin = onrampLimit?.onrampMin ?? null;

  // Live quote only when amount meets minimum — never hit API below min
  useEffect(() => {
    if (fiatCurrency && limits && onrampMin === null) {
      setApiError({ message: 'Convia did not return an on-ramp limit for this currency. Buying is unavailable until the limit is configured.' });
      setQuote(null);
      setQuoting(false);
      return;
    }
    if (!selectedAsset || !fiatCurrency || !limits || onrampMin === null || !fiatAmount || Number(fiatAmount) <= 0 || !gates.canOnramp) {
      setQuote(null);
      setQuoting(false);
      return;
    }
    if (onrampMin > 0 && Number(fiatAmount) < onrampMin) {
      setQuote(null);
      setQuoting(false);
      return;
    }
    let cancelled = false;
    setQuoting(true);
    const t = setTimeout(() => {
      void fiatApi
        .localOnrampQuote({
          fiatCurrency,
          fiatAmount,
          toAsset: selectedAsset.symbol,
        })
        .then((q) => {
          if (!cancelled) {
            setQuote(q);
            setApiError(null);
          }
        })
        .catch((err) => {
          if (cancelled) return;
          if (err instanceof ApiError) {
            setApiError({ code: err.code, message: err.body.message || err.message });
            setQuote(null);
          }
        })
        .finally(() => {
          if (!cancelled) setQuoting(false);
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [fiatAmount, fiatCurrency, selectedAsset?.symbol, gates.canOnramp, amountMode, onrampMin, limits, selectedAsset]);

  const youGet = quote ? Number(quote.netCrypto) : 0;
  const usdAmount =
    amountMode === 'usd'
      ? Number(amount) || 0
      : Number(currency.rate) > 0
        ? (Number(amount) || 0) / Number(currency.rate)
        : 0;
  const feeDisplay = quote ? Number(quote.feeAmount) : 0;


  const placeOrder = async () => {
    if (!userId || !selectedAsset || !fiatCurrency || !limits || onrampMin === null || !quote || Date.parse(quote.expiresAt) <= Date.now() || !gates.canOnramp) {
      setApiError({ message: limitsError || 'A current country-specific quote and fiat limit are required before buying.' });
      return;
    }
    const customerEmail = (authEmail || profile?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      setApiError({ message: 'Add an email address to your profile before creating a payment order.' });
      return;
    }
    setSubmitting(true);
    setApiError(null);
    setPaymentOutcome('processing');
    setCardConfirming(false);
    try {
      orderIdempotencyRef.current ||= newIdempotencyKey();
      if (paymentMethod === 'card') {
        // PaymentIntent — no PAN on Convia; Flutterwave/Monnify open overlay on this page
        const payment = await createCardPayment({
          amount: fiatAmount,
          currency: fiatCurrency,
          asset: selectedAsset.symbol,
          callbackUrl: typeof window !== 'undefined' ? `${window.location.origin}/payments/return` : undefined,
          idempotencyKey: orderIdempotencyRef.current,
        });
        setCardPaymentId(payment.id);
        const action = payment.customerAction;
        if (action?.type === 'HOSTED_FIELDS') {
          const inline = await openInlineCardCheckout({
            action,
            amount: action.amount || payment.amount || fiatAmount,
            currency: action.currency || payment.currency || fiatCurrency,
            email: customerEmail,
            customerName: profile?.displayName || undefined,
            description: `Buy ${selectedAsset.symbol}`,
          });
          if (inline.status === 'error' || inline.status === 'closed') {
            setPaymentOutcome('unknown');
            setCardConfirming(false);
            setStep('done');
            return;
          }
        } else if (action?.type === 'REDIRECT' && action.url) {
          // Fallback only when public keys not configured on provider
          window.open(action.url, '_blank', 'noopener,noreferrer');
        }
        setCardConfirming(true);
        setStep('processing');
        // Poll the authoritative payment status; a timeout is not a failure or a credit.
        const started = Date.now();
        let lastPaymentStatus = String(payment.status || '').toUpperCase();
        while (Date.now() - started < 120_000) {
          await new Promise((r) => setTimeout(r, 2500));
          let latest;
          try {
            latest = await refreshPayment(payment.id);
          } catch {
            setPaymentOutcome('unknown');
            setCardConfirming(false);
            setStep('done');
            return;
          }
          lastPaymentStatus = String(latest.status || '').toUpperCase();
          if (lastPaymentStatus === 'SUCCESS') {
            if (userId) {
              void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
              void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
              void queryClient.invalidateQueries({ queryKey: queryKeys.notifications(userId) });
            }
            setCardConfirming(false);
            setPaymentOutcome('completed');
            setStep('done');
            return;
          }
          if (['FAILED', 'CANCELLED', 'EXPIRED'].includes(lastPaymentStatus)) {
            setPaymentOutcome('failed');
            setCardConfirming(false);
            setStep('done');
            return;
          }
          if (lastPaymentStatus === 'RECONCILIATION_REQUIRED') {
            setApiError({ message: 'Payment is being verified. Your wallet will update after confirmation.' });
            setPaymentOutcome('processing');
            setStep('done');
            return;
          }
        }
        setPaymentOutcome(['PENDING', 'PROCESSING', 'RECONCILIATION_REQUIRED'].includes(lastPaymentStatus) ? 'processing' : 'unknown');
        setStep('done');
        return;
      }

      const res = await fiatApi.localOnrampOrder({
        userId,
        email: customerEmail,
        fiatCurrency,
        fiatAmount,
        toAsset: selectedAsset.symbol,
        method: 'bank_transfer',
        idempotencyKey: orderIdempotencyRef.current,
      });
      // Normalize provider payload → payment.* the UI expects
      const payRaw = (res as { payment?: Record<string, unknown>; bank?: Record<string, unknown> }).payment
        || (res as { bank?: Record<string, unknown> }).bank
        || {};
      const normalized: LocalOnrampOrder = {
        ...res,
        payment: {
          provider: String(payRaw.provider ?? res.provider ?? ''),
          externalId: String(payRaw.externalId ?? payRaw.transactionReference ?? ''),
          reference: String(payRaw.reference ?? res.reference ?? ''),
          amount: String(payRaw.amount ?? res.quote?.fiatAmount ?? fiatAmount),
          currency: String(payRaw.currency ?? res.quote?.fiatCurrency ?? fiatCurrency),
          bankName: String(payRaw.bankName ?? payRaw.bank_name ?? payRaw.destinationBankName ?? '') || undefined,
          accountNumber: String(payRaw.accountNumber ?? payRaw.account_number ?? payRaw.accountNumber ?? '') || undefined,
          accountName: String(payRaw.accountName ?? payRaw.account_name ?? payRaw.accountName ?? '') || undefined,
          checkoutUrl: payRaw.checkoutUrl ? String(payRaw.checkoutUrl) : undefined,
          accessCode: payRaw.accessCode ? String(payRaw.accessCode) : undefined,
          status: String(payRaw.status ?? res.status ?? 'unknown'),
          expiresAt: (payRaw.expiresAt || payRaw.expiryDate || payRaw.expiredTime) as string | undefined,
        },
        expiresAt: (res as { expiresAt?: string }).expiresAt
          || (payRaw.expiresAt as string | undefined)
          || (payRaw.expiryDate as string | undefined),
      };
      setOrder(normalized);
      const orderStatus = String(normalized.payment?.status || normalized.status || '').toLowerCase();
      if (['completed', 'credited', 'success', 'confirmed'].includes(orderStatus)) {
        setPaymentOutcome('completed');
        setStep('done');
        void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
        return;
      }
      if (['failed', 'rejected', 'cancelled', 'expired', 'reversed'].includes(orderStatus)) {
        setPaymentOutcome('failed');
        setStep('done');
        return;
      }
      if (['pending', 'processing', 'created', 'awaiting_payment', 'pending_funding'].includes(orderStatus)) {
        setStep('processing');
        if (!normalized.payment?.accountNumber) {
          setApiError({ message: res.note || 'Your payment account is still being prepared. Keep this order open and wait for the account details.' });
        }
        return;
      }
      setPaymentOutcome('unknown');
      setStep('done');
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        orderIdempotencyRef.current = null;
        setApiError({ code: err.code, message: err.body.message || err.message });
      } else {
        setPaymentOutcome('unknown');
        setStep('done');
        void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
      }
    } finally {
      setSubmitting(false);
    }
  };



  const checkPaid = async () => {
    if (!userId || checkingPaid) return;
    setCheckingPaid(true);
    setPaidToast(null);
    setApiError(null);

    const isCreditedStatus = (s: string) =>
      ['completed', 'credited', 'success', 'confirmed', 'paid', 'settled'].includes(
        String(s || '').toLowerCase(),
      );

    try {
      // 1) Authoritative: depositRequest list (works on production today)
      try {
        const rows = await listDepositRequests(userId);
        const list = Array.isArray(rows) ? rows : [];
        const match =
          list.find((r) => Boolean(order?.orderId) && r.id === order?.orderId) ||
          list.find(
            (r) =>
              Boolean(order?.reference) &&
              String(r.externalPaymentRef || '') === String(order?.reference),
          );

        if (match && isCreditedStatus(match.status)) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
          setPaymentOutcome('completed');
          setStep('done');
          return;
        }
        if (match && ['failed', 'rejected', 'cancelled', 'expired', 'reversed'].includes(String(match.status).toLowerCase())) {
          setPaymentOutcome('failed');
          setStep('done');
          return;
        }

        if (match) {
          setPaidToast('The bank has not confirmed this exact payment yet. Keep this order open and check again later.');
          return;
        }
      } catch {
        /* fall through */
      }

      // 2) Check the authoritative status for this exact order
      if (order?.orderId) {
        try {
          const st = await getLocalOnrampOrder(order.orderId);
          if (st.credited || isCreditedStatus(st.status)) {
            void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
            setPaymentOutcome('completed');
            setStep('done');
            return;
          }
          if (['failed', 'rejected', 'cancelled', 'expired', 'reversed'].includes(String(st.status).toLowerCase())) {
            setPaymentOutcome('failed');
            setStep('done');
            return;
          }
        } catch {
          /* Keep the payment open when the exact-order status cannot be read. */
        }
      }

      setPaidToast(
        'Payment is not confirmed yet. Keep this order open and check the exact payment status again later.',
      );
    } catch {
      setPaidToast('Could not verify payment right now. Try again in a moment.');
    } finally {
      setCheckingPaid(false);
    }
  };



  if (!selectedAsset) {
    return (
      <div className="flex flex-col h-full items-center justify-center px-6 text-center" style={{ background: 'var(--background)' }}>
        <PageTop />
        <p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{assetsLoading ? 'Loading supported assets…' : 'No supported assets are available for buying right now.'}</p>
        <button type="button" onClick={goBack} className="mt-5 h-11 px-6 rounded-full font-semibold" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>Back</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
      <PageTop />
      <div className="px-5 pt-2">
        <GateHint mode="onramp" />
        {apiError && (
          <FeatureAlert
            reason={mapApiCodeToReason(apiError.code)}
            message={apiError.message}
            detail={apiError.code}
          />
        )}
        {!payCurrency && <FeatureAlert reason="generic" message="Your account country is missing or not supported for local purchases. Complete your profile before buying." />}
        {limitsLoading && <FeatureAlert reason="generic" message="Loading the current fiat limits for your account country…" />}
        {limitsError && <FeatureAlert reason="generic" message={limitsError} />}

      </div>

      <PageHeader
        title="Buy crypto"
        leading={
          <BackButton
            onClick={step === 'form' ? goBack : step === 'review' ? () => setStep('form') : goBack}
          />
        }
        className="mb-2"
      />

      <div className="flex-1 overflow-y-auto px-5">
        <AnimatePresence mode="wait">
          {step === 'form' && (
            <OnRampFormStep
              minFiat={onrampMin ?? 0}
              currency={payCurrencyDisplay}
              format={format}
              amount={amount}
              setAmount={(value) => { setAmount(value); orderIdempotencyRef.current = null; }}
              amountMode={amountMode}
              setAmountMode={() => {}}
              usdAmount={usdAmount}
              rampAssets={cryptoAssets}
              selectedAsset={selectedAsset}
              setSelectedAsset={(asset) => { setSelectedAsset(asset); orderIdempotencyRef.current = null; }}
              showTokenDropdown={showTokenDropdown}
              setShowTokenDropdown={setShowTokenDropdown}
              paymentMethod={paymentMethod === 'card' ? 'card' : 'bank'}
              setPaymentMethod={(m) => { setPaymentMethod(m === 'card' ? 'card' : 'bank'); orderIdempotencyRef.current = null; }}
              cards={[]}
              selectedCardId={null}
              setSelectedCardId={() => {}}
              showNewCard={false}
              setShowNewCard={() => {}}
              newCard={{ number: '', expiry: '', cvc: '', name: '' }}
              setNewCard={() => {}}
              onAddCard={() => {}}
              fee={feeDisplay}
              youGet={youGet}
              quote={quote}
              quoting={quoting}
              submitting={submitting}
              onPreview={() => {
                if (!gates.canOnramp || submitting) return;
                if (!quote || Number(fiatAmount) <= 0) return;
                void placeOrder();
              }}
            />
          )}

          {step === 'review' && (
            <OnRampReviewStep
              currency={payCurrencyDisplay}
              format={format}
              amount={amount}
              selectedAsset={selectedAsset}
              youGet={youGet}
              fee={feeDisplay}
              paymentMethod={paymentMethod === 'card' ? 'card' : 'bank'}
              newCard={{ number: '', expiry: '', cvc: '', name: '' }}
              setNewCard={() => {}}
              confirming={submitting}
              onConfirm={() => {
                if (!gates.canOnramp || submitting) return;
                void placeOrder();
              }}
            />
          )}

          {step === 'processing' && cardConfirming && (
            <div className="flex flex-col items-center justify-center min-h-[55vh] px-5 text-center">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mb-5"
                style={{
                  background: 'color-mix(in oklab, var(--primary) 14%, var(--card))',
                  border: '1px solid color-mix(in oklab, var(--primary) 28%, var(--border))',
                }}
              >
                <span className="inline-block w-7 h-7 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }} />
              </div>
              <p style={{ color: 'var(--muted-foreground)', fontSize: 11, fontWeight: 650, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                Confirming card payment
              </p>
              <p style={{ color: 'var(--foreground)', fontWeight: 800, fontSize: 18, marginTop: 8 }}>
                Securing your {selectedAsset.symbol}
              </p>
              <p style={{ color: 'var(--muted-foreground)', fontSize: 13, marginTop: 8, maxWidth: 280 }}>
                Waiting for provider confirmation. Your wallet will update after the payment is verified.
              </p>
            </div>
          )}
          {step === 'processing' && !cardConfirming && (
            <OnRampProcessingStep
              currency={payCurrencyDisplay}
              amount={String(order?.payment?.amount || order?.quote?.fiatAmount || fiatAmount || amount)}
              youGet={youGet}
              symbol={selectedAsset.symbol}
              bankName={order?.payment?.bankName}
              accountNumber={order?.payment?.accountNumber}
              accountName={order?.payment?.accountName}
              reference={order?.payment?.reference || order?.reference}
              expiresAt={(order?.payment as { expiresAt?: string } | undefined)?.expiresAt
                || (order as { expiresAt?: string } | null)?.expiresAt
                || null}
              checking={checkingPaid}
              toast={paidToast}
              onDismissToast={() => setPaidToast(null)}
              onConfirmPaid={() => void checkPaid()}
            />
          )}

          {step === 'done' && (
            <OnRampDoneStep youGet={youGet} symbol={selectedAsset.symbol} status={paymentOutcome} onDone={goBack} />
          )}
        </AnimatePresence>
        {quoting && step === 'form' && (
          <p className="text-center text-xs mt-2" style={{ color: 'var(--muted-foreground)' }}>
            Fetching live quote…
          </p>
        )}
      </div>
    </div>
  );
}
