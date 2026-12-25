import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, AlertTriangle } from 'lucide-react';
import { type Asset } from '../../../shared/data/mockData';
import { AssetPicker } from '../../../shared/components/AssetPicker';
import { useCurrency } from '../../../shared/context/CurrencyContext';
import { STABLE_SYMBOLS, decimalsFor, exactAmountString } from '../components/swap/utils';
import { SwapAssetCard } from '../components/swap/SwapAssetCard';
import { SwapDirectionButton } from '../components/swap/SwapDirectionButton';
import { SwapRateRow, PriceImpactRow } from '../components/swap/SwapRateRow';
import { SlippageSelector } from '../components/swap/SlippageSelector';
import { SwapRouteSummary } from '../components/swap/SwapRouteSummary';
import { SwapReviewSheet } from '../components/swap/SwapReviewSheet';
import { SwapProcessingOverlay } from '../components/swap/SwapProcessingOverlay';
import { SwapSuccessView, type SwapSettlement } from '../components/swap/SwapSuccessView';
import { EmptyCatalogBanner } from '../../../shared/components/EmptyCatalogBanner';
import { useWalletAssets } from '../../../shared/hooks/useWalletAssets';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { useAuth } from '../../../shared/context/AuthContext';
import { useAccountGates } from '../../../shared/hooks/useAccountGates';
import { GateHint } from '../../../shared/components/AccountStatusBanners';
import { queryClient, queryKeys } from '../../../shared/query/queryClient';
import { FeatureAlert, mapApiCodeToReason } from '../../../shared/components/FeatureAlert';
import { WalletFeatureBanner } from '../../../shared/components/WalletFeatureBanner';
import { executeSwap, getSwapQuote } from '../../../shared/api/swap';
import { ApiError } from '../../../shared/api/types';
import { newIdempotencyKey } from '../../../shared/api/client';
import { PageTop } from '../../../shared/components/PageTop';
import { PageHeader } from '../../../shared/components/PageHeader';

interface SwapScreenProps {
  goBack: () => void;
  navigate?: (screen: string, param?: string) => void;
  presetSymbol?: string;
}

type SwapPhase = 'idle' | 'review' | 'swapping' | 'success';

function pickDefaultFrom(assets: Asset[]): Asset | undefined {
  if (!assets.length) return undefined;
  const positive = assets.filter((a) => Number(a.balance) > 0);
  if (positive.length) {
    const byValue = [...positive].sort((a, b) => (b.valueUSD || 0) - (a.valueUSD || 0));
    const stables = positive.filter((a) => ['USDT', 'USDC'].includes(a.symbol.toUpperCase()));
    if (stables.length) {
      const bestStable = [...stables].sort((a, b) => (b.valueUSD || 0) - (a.valueUSD || 0))[0];
      const top = byValue[0];
      if ((bestStable.valueUSD || 0) >= (top.valueUSD || 0) * 0.2) return bestStable;
    }
    return byValue[0];
  }
  return (
    assets.find((a) => a.symbol === 'USDT') ||
    assets.find((a) => a.symbol === 'ETH') ||
    assets[0]
  );
}

function pickDefaultTo(assets: Asset[], fromSym: string): Asset | undefined {
  if (!assets.length) return undefined;
  const others = assets.filter((a) => a.symbol !== fromSym);
  return (
    others.find((a) => a.symbol === 'USDT') ||
    others.find((a) => a.symbol === 'USDC') ||
    others[0] ||
    assets[0]
  );
}

export function SwapScreen({ goBack, navigate, presetSymbol }: SwapScreenProps) {
  const { t } = useLanguage();
  const { swapAssets: cryptoAssets, loading: registryLoading } = useWalletAssets();
  useEffect(() => {
    if (!cryptoAssets.length) return;
  }, [cryptoAssets]);
  const { userId } = useAuth();
  // Fresh balances every time user opens Swap
  useEffect(() => {
    if (!userId) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
  }, [userId]);
  const gates = useAccountGates();
  const [apiBlock, setApiBlock] = useState<{ code?: string; message?: string } | null>(null);
  const { format, currency } = useCurrency();

  const [fromAsset, setFromAsset] = useState<Asset>({
  id: 'loading',
  symbol: '…',
  name: 'Loading',
  price: 0,
  change24h: 0,
  balance: 0,
  valueUSD: 0,
  color: 'var(--muted-foreground)',
  bgColor: 'var(--muted)',
  chains: [],
  sparkline: [],
} as Asset);
  const [toAsset, setToAsset] = useState<Asset>({
  id: 'loading',
  symbol: '…',
  name: 'Loading',
  price: 0,
  change24h: 0,
  balance: 0,
  valueUSD: 0,
  color: 'var(--muted-foreground)',
  bgColor: 'var(--muted)',
  chains: [],
  sparkline: [],
} as Asset);
  const [defaultsReady, setDefaultsReady] = useState(false);

  // Smart defaults: prefer non-zero balance for "from"; never prefer zero when alternatives exist
  useEffect(() => {
    if (!cryptoAssets.length) return;
    if (presetSymbol) {
      const hit = cryptoAssets.find((a) => a.symbol.toUpperCase() === presetSymbol.toUpperCase());
      if (hit) {
        setFromAsset(hit);
        const other = pickDefaultTo(cryptoAssets, hit.symbol);
        if (other) setToAsset(other);
        setDefaultsReady(true);
        return;
      }
    }
    if (defaultsReady) {
      const f = cryptoAssets.find((a) => a.symbol === fromAsset.symbol);
      const tt = cryptoAssets.find((a) => a.symbol === toAsset.symbol);
      if (f) setFromAsset(f);
      if (tt) setToAsset(tt);
      return;
    }
    const from = pickDefaultFrom(cryptoAssets);
    if (!from) return;
    const to = pickDefaultTo(cryptoAssets, from.symbol);
    setFromAsset(from);
    if (to) setToAsset(to);
    setDefaultsReady(true);
  }, [cryptoAssets, presetSymbol]);

  const [fromAmount, setFromAmount] = useState<string>('');
  const [slippage, setSlippage] = useState<string>('0.5%');
  const [customSlippage, setCustomSlippage] = useState<string>('');
  const [showSlippage, setShowSlippage] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<SwapPhase>('idle');
  const [settlement, setSettlement] = useState<SwapSettlement | null>(null);
  const [rateRefreshing, setRateRefreshing] = useState(false);
  const [ratePulse, setRatePulse] = useState(0);

  const effectiveSlippage = useMemo(() => (customSlippage ? `${customSlippage}%` : slippage), [customSlippage, slippage]);
  const slippageNum = useMemo(() => {
    const n = parseFloat(effectiveSlippage);
    return Number.isFinite(n) ? n / 100 : 0.005;
  }, [effectiveSlippage]);

  const fromNum = useMemo(() => {
    const n = Number(fromAmount);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [fromAmount]);


  // Keep selected tokens' balances in sync with live portfolio (fixes zero balance on open)
  useEffect(() => {
    if (!cryptoAssets.length) return;
    setFromAsset((prev) => {
      const hit = cryptoAssets.find((a) => a.symbol === prev.symbol);
      return hit ? { ...hit } : prev;
    });
    setToAsset((prev) => {
      const hit = cryptoAssets.find((a) => a.symbol === prev.symbol);
      return hit ? { ...hit } : prev;
    });
  }, [cryptoAssets]);

  const rate = useMemo(() => (toAsset.price === 0 ? 0 : fromAsset.price / toAsset.price), [fromAsset, toAsset]);

  const toAmount = useMemo(() => (fromNum <= 0 ? 0 : (fromNum * fromAsset.price) / toAsset.price), [fromNum, fromAsset, toAsset]);

  const priceImpactPct = useMemo(() => {
    if (fromNum <= 0) return 0;
    const usdValue = fromNum * fromAsset.price;
    return Math.min((usdValue / 50000) * 3 + 0.05, 3);
  }, [fromNum, fromAsset]);

  const minReceived = useMemo(() => (toAmount <= 0 ? 0 : toAmount * (1 - slippageNum)), [toAmount, slippageNum]);

  const networkFeeUSD = useMemo(() => {
    if (fromNum <= 0) return 0;
    const baseFee = fromAsset.chains.includes('Solana') ? 0.0005 : 0.001;
    return fromNum * fromAsset.price * baseFee;
  }, [fromNum, fromAsset]);

  const route = useMemo(() => {
    if (fromAsset.id === toAsset.id) return [fromAsset.symbol];
    const fromStable = STABLE_SYMBOLS.has(fromAsset.symbol);
    const toStable = STABLE_SYMBOLS.has(toAsset.symbol);
    if (fromStable && toStable) return [fromAsset.symbol, toAsset.symbol];
    if (fromStable) return [fromAsset.symbol, toAsset.symbol];
    if (toStable) return [fromAsset.symbol, toAsset.symbol];
    return [fromAsset.symbol, 'USDT', toAsset.symbol];
  }, [fromAsset, toAsset]);

  const fromUSD = useMemo(() => fromNum * fromAsset.price, [fromNum, fromAsset]);
  const toUSD = useMemo(() => toAmount * toAsset.price, [toAmount, toAsset]);

  const sameAsset = fromAsset.id === toAsset.id;
  // Float tolerance so MAX never falsely flags insufficient
  const insufficientBalance = fromNum > fromAsset.balance + 1e-10;
  const hasInput = fromNum > 0;
  const canSwap = hasInput && !sameAsset && !insufficientBalance && !error;

  const handleFromAmount = useCallback((val: string) => {
    const cleaned = val.replace(/[^0-9.]/g, '');
    setFromAmount(cleaned);
    const n = Number(cleaned);
    if (cleaned && (!Number.isFinite(n) || n < 0)) { setError('Enter a valid amount'); return; }
    if (sameAsset) { setError('Cannot swap to the same asset'); return; }
    if (n > fromAsset.balance + 1e-10) {
      setError(`Insufficient balance. Max ${exactAmountString(fromAsset.balance)} ${fromAsset.symbol}`);
      return;
    }
    setError('');
  }, [fromAsset, sameAsset]);

  const setPercentage = useCallback((pct: number) => {
    const bal = Number(fromAsset.balance) || 0;
    if (pct >= 0.999) {
      // Full balance — exact string, no toFixed rounding
      handleFromAmount(exactAmountString(bal));
      return;
    }
    handleFromAmount(exactAmountString(bal * pct));
  }, [fromAsset, handleFromAmount]);

  const flipAssets = useCallback(() => {
    setFromAsset(toAsset);
    setToAsset(fromAsset);
    setFromAmount('');
    setError('');
    swapIdempotencyRef.current = null;
    setRatePulse((p) => p + 1);
  }, [fromAsset, toAsset]);

  const selectFromAsset = useCallback((a: Asset) => {
    setFromAsset(a);
    setFromAmount('');
    setError(a.id === toAsset.id ? 'Cannot swap to the same asset' : '');
  }, [toAsset]);

  const selectToAsset = useCallback((a: Asset) => {
    setToAsset(a);
    setError(a.id === fromAsset.id ? 'Cannot swap to the same asset' : '');
  }, [fromAsset]);

  const refreshRate = useCallback(() => {
    setRateRefreshing(true);
    setRatePulse((p) => p + 1);
    setTimeout(() => setRateRefreshing(false), 700);
  }, []);


  const [quoteOut, setQuoteOut] = useState<string | null>(null);
  const [quoteRate, setQuoteRate] = useState<string | null>(null);
  const [quoteFee, setQuoteFee] = useState<string | null>(null);
  const [quoteFeeBps, setQuoteFeeBps] = useState<number | null>(null);
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const swapIdempotencyRef = useRef<string | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);


  useEffect(() => { swapIdempotencyRef.current = null; }, [quoteId]);

  // Live quote — toAmount is NET after platform fee (do not re-apply fee on UI)
  useEffect(() => {
    if (!fromNum || sameAsset || !fromAsset.symbol || !toAsset.symbol) {
      setQuoteOut(null);
      setQuoteRate(null);
      setQuoteFee(null);
      setQuoteFeeBps(null);
      setQuoteId(null);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    const timer = setTimeout(() => {
      void getSwapQuote({
        fromAsset: fromAsset.symbol,
        toAsset: toAsset.symbol,
        amount: String(fromNum),
      })
        .then((q) => {
          if (cancelled) return;
          setQuoteOut(q.toAmount);
          setQuoteRate(String(q.rate));
          setQuoteFee((q as { feeAmount?: string; fee?: string }).feeAmount || (q as { fee?: string }).fee || '0');
          setQuoteFeeBps(typeof q.feeBps === 'number' ? q.feeBps : null);
          setQuoteId((q as { quoteId?: string }).quoteId || null);
          setError('');
        })
        .catch((err) => {
          if (cancelled) return;
          setQuoteOut(null);
          setQuoteFee(null);
          if (err instanceof ApiError) {
            setError(err.body.message || err.message || 'Quote unavailable');
          } else {
            setError('Quote unavailable');
          }
        })
        .finally(() => {
          if (!cancelled) setQuoteLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      setQuoteLoading(false);
    };
  }, [fromNum, fromAsset.symbol, toAsset.symbol, sameAsset]);

  /** Amount user receives — always from API quote (fee already deducted). */
  const receiveAmount = quoteOut != null && Number(quoteOut) > 0 ? Number(quoteOut) : 0;
  const receiveUSD = receiveAmount * (toAsset.price || 0);
  const displayRate = quoteRate != null && Number(quoteRate) > 0 ? Number(quoteRate) : rate;
  const platformFee = quoteFee != null ? Number(quoteFee) : 0;
  const canConfirmSwap = canSwap && receiveAmount > 0 && !quoteLoading && gates.canSwap;
  const openReview = useCallback(() => {
    // Compact confirm sheet only — execution is instant after Confirm
    if (canConfirmSwap) setPhase('review');
  }, [canConfirmSwap]);

  const confirmSwap = useCallback(async () => {
    setApiBlock(null);
    setPhase('swapping');
    try {
      if (!userId) throw new ApiError(401, { code: 'unauthorized', message: 'Sign in required' });
      if (!quoteId) throw new ApiError(400, { code: 'no_quote', message: 'Get a fresh quote first' });
      swapIdempotencyRef.current ||= newIdempotencyKey();
      const res = await executeSwap({ userId, quoteId, idempotencyKey: swapIdempotencyRef.current });
      const rawStatus = String(res.status || '').toLowerCase();
      const responseAmountIn = Number(res.fromAmount);
      const responseAmountOut = Number(res.toAmount);
      const hasAuthoritativeResult = Boolean(
        res.transactionId &&
        responseAmountIn > 0 &&
        responseAmountOut > 0 &&
        ['completed', 'complete', 'success', 'confirmed'].includes(rawStatus),
      );
      const status: SwapSettlement['status'] = hasAuthoritativeResult
        ? 'completed'
        : ['pending', 'processing', 'queued'].includes(rawStatus)
          ? 'processing'
          : 'unknown';
      setSettlement({
        fromSymbol: String(res.fromAsset || fromAsset.symbol).toUpperCase(),
        toSymbol: String(res.toAsset || toAsset.symbol).toUpperCase(),
        amountIn: Number.isFinite(responseAmountIn) && responseAmountIn > 0 ? responseAmountIn : fromNum,
        amountOut: Number.isFinite(responseAmountOut) && responseAmountOut > 0 ? responseAmountOut : 0,
        rate: Number(res.rate) || 0,
        fee: Number(res.feeAmount) || 0,
        feeBps: Number(res.feeBps) || 0,
        feeAsset: String(res.toAsset || toAsset.symbol).toUpperCase(),
        status,
      });
      setPhase('success');
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
      }
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      const code = apiError?.code || '';
      const definitiveRejection = Boolean(
        apiError &&
        apiError.status >= 400 &&
        apiError.status < 500 &&
        apiError.status !== 409 &&
        code !== 'quote_consumed',
      );
      if (definitiveRejection) {
        swapIdempotencyRef.current = null;
        setPhase('idle');
        if (apiError) setApiBlock({ code: apiError.code, message: apiError.body.message || apiError.message });
      } else {
        setSettlement({
          fromSymbol: fromAsset.symbol.toUpperCase(),
          toSymbol: toAsset.symbol.toUpperCase(),
          amountIn: fromNum,
          amountOut: 0,
          rate: 0,
          fee: 0,
          feeBps: 0,
          feeAsset: toAsset.symbol.toUpperCase(),
          status: 'unknown',
        });
        setPhase('success');
        if (userId) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
        }
      }
    }
  }, [fromAsset, toAsset, fromNum, userId, quoteId]);

  const resetSwap = useCallback(() => {
    setPhase('idle');
    setSettlement(null);
    setFromAmount('');
    setError('');
    setRatePulse((p) => p + 1);
  }, []);

  const setSlippagePreset = useCallback((v: string) => { setSlippage(v); setCustomSlippage(''); }, []);
  const setCustomSlippageValue = useCallback((v: string) => setCustomSlippage(v.replace(/[^0-9.]/g, '')), []);

  if (phase === 'success' && settlement) {
    return (
      <SwapSuccessView
          settlement={settlement}
          onSwapAgain={resetSwap}
          onDone={goBack}
        />
    );
  }

  return (
    <div className="relative flex flex-col min-h-full h-full" style={{ background: 'var(--background)' }}>
      <PageTop />

      <PageHeader
        title={t('swap.title') || 'Swap'}
        className="px-5 pt-1 pb-4"
      />

      <div className="px-5 mb-2">
        {!registryLoading && cryptoAssets.length === 0 && <EmptyCatalogBanner />}
        <GateHint mode="swap" />
        <WalletFeatureBanner feature="swap" />
        {apiBlock && (
          <FeatureAlert
            reason={mapApiCodeToReason(apiBlock.code)}
            message={apiBlock.message}
            detail={apiBlock.code}
            onAction={undefined}
            actionLabel="Continue"
          />
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-6">
        <SwapAssetCard
          variant="from"
          asset={fromAsset}
          amount={fromAmount}
          onAmountChange={handleFromAmount}
          onOpenPicker={() => setShowFromPicker(true)}
          onMax={() => setPercentage(1)}
          balance={fromAsset.balance}
        />
        <SwapDirectionButton onClick={flipAssets} />
        <div className="mb-6">
          <SwapAssetCard
            variant="to"
            asset={toAsset}
            amount={receiveAmount}
            onOpenPicker={() => setShowToPicker(true)}
            quoteLoading={quoteLoading}
          />
        </div>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, height: 0, marginBottom: 0 }} animate={{ opacity: 1, height: 'auto', marginBottom: 12 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="overflow-hidden">
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-[12px]" style={{ background: 'var(--muted)', border: '1px solid var(--muted)' }}>
                <AlertTriangle size={14} style={{ color: 'var(--destructive)' }} />
                <p style={{ color: 'var(--destructive)', fontSize: 12, fontWeight: 500 }}>{error}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {hasInput && !error && (
          <>
            <SwapRateRow
              fromAsset={fromAsset}
              toAsset={toAsset}
              rate={displayRate || rate}
              ratePulse={ratePulse}
              rateRefreshing={rateRefreshing || quoteLoading}
              onRefresh={refreshRate}
            />
          </>
        )}

        <motion.button
          whileTap={{ scale: canConfirmSwap ? 0.97 : 1 }}
          onClick={openReview}
          disabled={!canConfirmSwap}
          className="w-full py-4 rounded-full flex items-center justify-center gap-2"
          style={{
            background: canConfirmSwap ? 'var(--primary)' : 'var(--muted)',
            color: canConfirmSwap ? 'var(--primary-foreground, #FFF)' : 'var(--muted-foreground)',
            fontWeight: 700,
            fontSize: 16,
          }}
        >
          {sameAsset
            ? 'Select different assets'
            : !hasInput
              ? 'Enter an amount'
              : insufficientBalance
                ? 'Insufficient balance'
                : quoteLoading
                  ? 'Fetching quote…'
                  : !receiveAmount
                    ? 'Waiting for quote'
                    : 'Continue'}
        </motion.button>
      </div>

      <AssetPicker open={showFromPicker} onClose={() => setShowFromPicker(false)} onSelect={selectFromAsset} excludeId={toAsset.id} title="Select token to pay" assets={cryptoAssets} selected={fromAsset} />
      <AssetPicker open={showToPicker} onClose={() => setShowToPicker(false)} onSelect={selectToAsset} excludeId={fromAsset.id} title="Select token to receive" assets={cryptoAssets} selected={toAsset} />

      <AnimatePresence>
        {phase === 'review' && (
          <SwapReviewSheet
            key="review"
            fromAsset={fromAsset}
            toAsset={toAsset}
            fromNum={fromNum}
            toAmount={receiveAmount}
            rate={displayRate || rate}
            confirming={false}
            onClose={() => setPhase('idle')}
            onConfirm={() => void confirmSwap()}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
                {phase === 'swapping' && (
          <SwapProcessingOverlay fromSymbol={fromAsset.symbol} toSymbol={toAsset.symbol} chainName={fromAsset.chains[0]} />
        )}
      </AnimatePresence>
    </div>
  );
}
