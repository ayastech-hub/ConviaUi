import { useWalletAssets } from '../../../shared/hooks/useWalletAssets';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { ArrowLeft, Loader, Lock } from 'lucide-react';
import type { Screen } from '../../../shared/data/mockData';
import { SERVICE_GROUPS, isBillService, type ServiceItem } from '../components/serviceData';
import { ProviderSelector } from '../components/ProviderSelector';
import { ServiceAmountInput } from '../components/ServiceAmountInput';
import { PaymentSummaryCard } from '../components/PaymentSummaryCard';
import { ServicePaymentSuccess, type ServiceSuccessInfo } from '../components/ServicePaymentSuccess';
import { useAuth } from '../../../shared/context/AuthContext';
import { useSupportedCountries } from '../../../shared/hooks/useSupportedCountries';
import * as billsApi from '../../../shared/api/bills';
import type { Biller } from '../../../shared/api/bills';
import { cacheProviderLogos, getCachedLogo } from '../../../shared/utils/logoCache';
import { queryKeys } from '../../../shared/query/queryClient';
import { ApiError } from '../../../shared/api/types';
import { newIdempotencyKey } from '../../../shared/api/client';
import { FeatureAlert, mapApiCodeToReason } from '../../../shared/components/FeatureAlert';
import { WalletFeatureBanner } from '../../../shared/components/WalletFeatureBanner';
import { useMyProfile } from '../../../shared/hooks/useMyProfile';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { PageTop } from '../../../shared/components/PageTop';
import { PinBoxes } from '../../../shared/components/PinBoxes';
import {
  detectNgOperator,
  AIRTIME_BILLER,
  DATA_BILLER,
  normalizeNgMobile,
} from '../../../shared/utils/ngPhone';
import { NetworkSheet } from '../components/NetworkSheet';

interface ServicesScreenProps {
  navigate: (s: Screen) => void;
  goBack: () => void;
  /** Fixed utility: airtime | data | electricity | bills (tv) | betting */
  serviceId: string;
}

function toCategory(serviceId: string): string {
  if (serviceId === 'bills' || serviceId === 'tv') return 'cable';
  return serviceId;
}

/** Single utility flow — no services hub. */
export function ServicesScreen({ navigate, goBack, serviceId }: ServicesScreenProps) {
  const { t } = useLanguage();
  const { userId } = useAuth();
  const { profile } = useMyProfile();
  const resolvedId = serviceId === 'tv' ? 'bills' : serviceId;
  const [activeService, setActiveService] = useState<string | null>(resolvedId);
  useEffect(() => { setActiveService(resolvedId); }, [resolvedId]);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [providerImage, setProviderImage] = useState<string | null>(null);
  const [selectedBillerCode, setSelectedBillerCode] = useState<string | null>(null);
  const [productCode, setProductCode] = useState<string | null>(null);
  const [meterType, setMeterType] = useState<'prepaid' | 'postpaid'>('prepaid');
  const [contactPhone, setContactPhone] = useState('');
  const [minLocalAmount, setMinLocalAmount] = useState<number | null>(null);
  const [liveVariations, setLiveVariations] = useState<Array<{ code: string; name: string; amount?: string }>>([]);
  const [loadingVariations, setLoadingVariations] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [meterNumber, setMeterNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [payAsset, setPayAsset] = useState<'USDT' | 'USDC' | 'BTC'>('USDT');
  const [step, setStep] = useState<'detail' | 'confirm' | 'success'>('detail');
  const [successInfo, setSuccessInfo] = useState<ServiceSuccessInfo | null>(null);
  const [billers, setBillers] = useState<Biller[]>([]);
  const [billerCurrency, setBillerCurrency] = useState('');
  const [loadingBillers, setLoadingBillers] = useState(false);
  const [paying, setPaying] = useState(false);
  const billIdempotencyRef = useRef<string | null>(null);
  const [networkSheetOpen, setNetworkSheetOpen] = useState(false);
  const [manualNetwork, setManualNetwork] = useState(false);
  const [prefixMismatch, setPrefixMismatch] = useState(false);
  const [pin, setPin] = useState<string[]>(Array(6).fill(''));
  const [pinError, setPinError] = useState('');
  const [apiError, setApiError] = useState<{ code?: string; message?: string } | null>(null);
  const { countries: marketCountries } = useSupportedCountries();
  const { assets: walletAssets } = useWalletAssets();
  const balanceFor = (sym: string) => {
    const row = (walletAssets || []).find((a: { symbol?: string; balance?: number | string }) =>
      String(a.symbol || '').toUpperCase() === sym,
    );
    const n = Number(row?.balance ?? 0);
    return Number.isFinite(n) ? n : 0;
  };
  const [country, setCountry] = useState('');

  useEffect(() => {
    if (!country && profile?.country) setCountry(String(profile.country).toUpperCase());
  }, [country, profile?.country]);

  const handleCountryChange = (nextCountry: string) => {
    setCountry(nextCountry.toUpperCase());
    setSelectedProvider(null);
    setSelectedBillerCode(null);
    setBillers([]);
    setProviderImage(null);
    setProductCode(null);
    setSelectedAmount(null);
    setCustomAmount('');
    setMinLocalAmount(null);
    setLiveVariations([]);
    setBillerCurrency('');
    setApiError(null);
    setManualNetwork(false);
    setPrefixMismatch(false);
  };

  /** Always open the fixed utility form (hub removed). */
  useEffect(() => {
    const id = serviceId === 'tv' ? 'bills' : serviceId;
    const item = SERVICE_GROUPS.flatMap((g) => g.items).find((i) => i.id === id);
    if (!item || !isBillService(id)) return;
    setActiveService(id);
    setSelectedAmount(null);
    setCustomAmount('');
    setMeterNumber('');
    setPhoneNumber('');
    setContactPhone('');
    setProductCode(null);
    setLiveVariations([]);
    setApiError(null);
    setPin(Array(6).fill(''));
    setPinError('');
    setMeterType('prepaid');
    setMinLocalAmount(null);
    setNetworkSheetOpen(false);
    setManualNetwork(false);
    setPrefixMismatch(false);
    if (id === 'data') {
      setSelectedBillerCode('mtn-data');
      setSelectedProvider('MTN Data');
      setProviderImage(getCachedLogo('mtn-data') || null);
    } else if (id === 'airtime') {
      setSelectedBillerCode('mtn');
      setSelectedProvider('MTN');
      setProviderImage(getCachedLogo('mtn') || null);
    } else if (id === 'bills') {
      setSelectedBillerCode('dstv');
      setSelectedProvider('DStv');
      setProviderImage(getCachedLogo('dstv') || null);
    } else {
      setSelectedProvider(null);
      setSelectedBillerCode(null);
      setProviderImage(null);
    }
    setStep('detail');
  }, [serviceId]);

  const activeItem = SERVICE_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeService);
  const localCurrency = billerCurrency.toUpperCase();
  const localAmountNum = (selectedAmount ?? parseFloat(customAmount)) || 0;
  const localAmountStr = String(localAmountNum);

  const handleServiceClick = (item: ServiceItem) => {
    if (isBillService(item.id)) {
      setActiveService(item.id);
      setSelectedAmount(null);
      setCustomAmount('');
      setMeterNumber('');
      setPhoneNumber('');
      setContactPhone('');
      setProductCode(null);
      setLiveVariations([]);
      setApiError(null);
      setPin(Array(6).fill(''));
      setPinError('');
      setMeterType('prepaid');
      setMinLocalAmount(null);
      setNetworkSheetOpen(false);
      setManualNetwork(false);
      setPrefixMismatch(false);
      // Defaults so packages load immediately (user can change at top)
      if (item.id === 'data') {
        setSelectedBillerCode('mtn-data');
        setSelectedProvider('MTN Data');
        setProviderImage(getCachedLogo('mtn-data') || null);
      } else if (item.id === 'airtime') {
        setSelectedBillerCode('mtn');
        setSelectedProvider('MTN');
        setProviderImage(getCachedLogo('mtn') || null);
      } else if (item.id === 'bills') {
        setSelectedBillerCode('dstv');
        setSelectedProvider('DStv');
        setProviderImage(getCachedLogo('dstv') || null);
      } else {
        setSelectedProvider(null);
        setSelectedBillerCode(null);
        setProviderImage(null);
      }
      setStep('detail');
    } else {
      navigate(item.id as Screen);
    }
  };

  const category = activeService ? toCategory(activeService) : '';
  const billersQuery = useQuery({
    queryKey: queryKeys.billers(country || 'none', category || 'airtime'),
    queryFn: async () => {
      const res = await billsApi.listBillers(country, category);
      const list = res.billers || [];
      cacheProviderLogos(
        list.map((b) => ({
          code: String(b.code || b.billerCode || ''),
          image: (b as { image?: string }).image || getCachedLogo(String(b.code || '')),
        })),
      );
      return res;
    },
    enabled: step === 'detail' && !!activeService && !!category && !!country,
    staleTime: 10 * 60_000,
  });
  useEffect(() => {
    if (billersQuery.data) {
      const list = billersQuery.data.billers || [];
      setBillers(list);
      setBillerCurrency(String(billersQuery.data.currency || '').toUpperCase());
      const selected = list.find((b) => String(b.code || b.billerCode || '') === selectedBillerCode);
      const chosen = selected || list[0];
      if (chosen) {
        const code = String(chosen.code || chosen.billerCode || '');
        const name = String(chosen.name || code);
        setSelectedBillerCode(code);
        setSelectedProvider(name);
        setProviderImage((chosen as { image?: string }).image || getCachedLogo(code) || null);
        const minimum = chosen.minAmount != null ? Number(chosen.minAmount) : NaN;
        setMinLocalAmount(Number.isFinite(minimum) && minimum > 0 ? minimum : null);
      } else {
        setSelectedBillerCode(null);
        setSelectedProvider(null);
        setProviderImage(null);
      }
    }
    if (billersQuery.isError) {
      setBillers([]);
      setBillerCurrency('');
      setSelectedBillerCode(null);
      setSelectedProvider(null);
      setProviderImage(null);
      if (billersQuery.error instanceof ApiError) {
        setApiError({ code: billersQuery.error.code, message: billersQuery.error.message });
      } else {
        setApiError({ message: 'Could not load providers for this country. Try again.' });
      }
    }
    setLoadingBillers(billersQuery.isLoading && !billersQuery.data);
  }, [billersQuery.data, billersQuery.isLoading, billersQuery.isError, billersQuery.error, selectedBillerCode]);


  const variationsQuery = useQuery({
    queryKey: queryKeys.variations(selectedBillerCode || '', country || 'none'),
    queryFn: () => billsApi.listVariations(selectedBillerCode!, country),
    enabled:
      step === 'detail' &&
      !!selectedBillerCode &&
      !!country &&
      (activeService === 'data' || activeService === 'bills'),
    staleTime: 10 * 60_000,
  });
  useEffect(() => {
    if (variationsQuery.data) setLiveVariations(variationsQuery.data.variations || []);
    else if (!selectedBillerCode) setLiveVariations([]);
    setLoadingVariations(variationsQuery.isLoading && !variationsQuery.data);
  }, [variationsQuery.data, variationsQuery.isLoading, selectedBillerCode]);

  const customerRef = useMemo(() => {
    if (activeService === 'electricity' || activeService === 'bills') return meterNumber.trim();
    if (activeService === 'data' || activeService === 'airtime') return normalizeNgMobile(phoneNumber);
    return phoneNumber.trim();
  }, [activeService, meterNumber, phoneNumber]);

  useEffect(() => {
    if (step !== 'detail' || !country || !selectedBillerCode || !customerRef) return;
    if (activeService !== 'electricity' && activeService !== 'bills') return;
    let cancelled = false;
    const tmr = setTimeout(() => {
      billsApi
        .validateCustomer({
          country,
          category: toCategory(activeService || ''),
          billerCode: selectedBillerCode,
          customerRef,
        })
        .then((res) => {
          if (cancelled) return;
          const m = res.minAmount != null ? Number(res.minAmount) : NaN;
          if (Number.isFinite(m) && m > 0) setMinLocalAmount(m);
        })
        .catch(() => undefined);
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(tmr);
    };
  }, [step, activeService, selectedBillerCode, customerRef, country]);


  // Auto-detect network from prefix; never lock — warn on mismatch if user overrode
  useEffect(() => {
    if (step !== 'detail') return;
    if (activeService !== 'data' && activeService !== 'airtime') {
      setPrefixMismatch(false);
      return;
    }
    const op = detectNgOperator(phoneNumber);
    if (!op) {
      setPrefixMismatch(false);
      return;
    }
    const map = activeService === 'data' ? DATA_BILLER : AIRTIME_BILLER;
    const suggested = map[op];
    if (!suggested || !billersQuery.data) return;
    const liveProvider = (billersQuery.data.billers || []).find(
      (b) => String(b.code || b.billerCode || '') === suggested.code,
    );

    if (!manualNetwork) {
      if (!liveProvider) {
        setSelectedBillerCode(null);
        setSelectedProvider(null);
        setProviderImage(null);
        setPrefixMismatch(true);
        return;
      }
      if (selectedBillerCode !== suggested.code) {
        setSelectedBillerCode(suggested.code);
        setSelectedProvider(String(liveProvider.name || suggested.name));
        setProviderImage((liveProvider as { image?: string }).image || getCachedLogo(suggested.code) || null);
        setProductCode(null);
        setSelectedAmount(null);
        setCustomAmount('');
      }
      setPrefixMismatch(false);
      return;
    }
    setPrefixMismatch(selectedBillerCode !== suggested.code);
  }, [phoneNumber, activeService, step, selectedBillerCode, manualNetwork, billersQuery.data]);

  const canPay = () => {
    const providerAvailable = Boolean(billersQuery.data?.billers?.some((b) => String(b.code || b.billerCode || '') === selectedBillerCode));
    if (!(country && billerCurrency && providerAvailable && localAmountNum > 0 && selectedProvider && selectedBillerCode && customerRef && !paying)) return false;
    if ((activeService === 'data' || activeService === 'bills') && !productCode) return false;
    if (activeService === 'electricity' && contactPhone.replace(/\D/g, '').length < 10) return false;
    if (minLocalAmount != null && localAmountNum < minLocalAmount) return false;
    return true;
  };

  const goConfirm = () => {
    if (!canPay()) return;
    if (!userId) {
      setApiError({ message: 'Sign in required' });
      return;
    }
    setApiError(null);
    setPin(Array(6).fill(''));
    setPinError('');
    setStep('confirm');
  };

  const submitPay = async () => {
    const pinStr = pin.join('');
    if (pinStr.length < 6) {
      setPinError('Enter your 6-digit PIN');
      return;
    }
    if (!userId || !country || !billerCurrency || !selectedBillerCode || !activeService) return;

    setPaying(true);
    setPinError('');
    setApiError(null);
    try {
      // Reuse one key for this payment intent so an uncertain retry cannot create a second debit.
      billIdempotencyRef.current ||= newIdempotencyKey();
      // Backend recomputes crypto debit from localAmount via token→USDT→FX
      const res = await billsApi.payBill({
        userId,
        pin: pinStr,
        country,
        category: toCategory(activeService),
        billerCode: selectedBillerCode,
        customerRef,
        amount: '0',
        asset: payAsset,
        localAmount: localAmountStr,
        localCurrency,
        productCode:
          activeService === 'electricity'
            ? meterType
            : productCode || undefined,
        contactPhone:
          activeService === 'electricity' || activeService === 'bills'
            ? contactPhone || phoneNumber || undefined
            : undefined,
        idempotencyKey: billIdempotencyRef.current,
      });

      const st = String(res.status || '').toLowerCase();
      const status: ServiceSuccessInfo['status'] =
        ['completed', 'success', 'successful'].includes(st)
          ? 'completed'
          : st === 'failed' || st === 'rejected'
            ? 'failed'
            : st === 'reversed'
              ? 'reversed'
              : ['processing', 'pending', 'pending_provider_reconciliation', 'queued'].includes(st)
                ? 'processing'
                : 'unknown';

      setSuccessInfo({
        label: activeItem?.label ?? activeService,
        provider: selectedProvider || res.billerCode || '',
        localAmount: res.localAmount || localAmountStr,
        localCurrency: res.localCurrency || localCurrency,
        cryptoAmount: res.amount,
        cryptoAsset: res.asset || payAsset,
        status,
        paymentId: res.id || undefined,
        externalRef: res.externalRef || undefined,
        failureReason: res.failureReason || undefined,
        customerRef,
      });
      setStep('success');
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        billIdempotencyRef.current = null;
        if (err.code?.includes('pin') || /pin/i.test(err.message)) {
          setPinError(err.message || 'Incorrect PIN');
        } else {
          setApiError({ code: err.code, message: err.message });
          setStep('detail');
        }
      } else {
        const uncertain = err instanceof ApiError
          ? err.code === 'pending_provider_reconciliation'
            ? 'processing'
            : 'unknown'
          : 'unknown';
        const paymentId = err instanceof ApiError && err.body?.billPaymentId
          ? String(err.body.billPaymentId)
          : undefined;
        setSuccessInfo({
          label: activeItem?.label ?? activeService ?? 'Bill payment',
          provider: selectedProvider || '',
          localAmount: localAmountStr,
          localCurrency,
          status: uncertain,
          paymentId,
          failureReason: err instanceof Error ? err.message : 'Payment status could not be confirmed.',
          customerRef,
        });
        void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(userId, 50) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) });
        setStep('success');
      }
    } finally {
      setPaying(false);
    }
  };

  const reset = () => {
    goBack();
    setActiveService(resolvedId);
    setSelectedProvider(null);
    setProviderImage(null);
    setSelectedBillerCode(null);
    setProductCode(null);
    setMinLocalAmount(null);
    setMeterType('prepaid');
    setContactPhone('');
    setLiveVariations([]);
    setSuccessInfo(null);
    billIdempotencyRef.current = null;
    setApiError(null);
    setPin(Array(6).fill(''));
    setPinError('');
    setSelectedAmount(null);
    setCustomAmount('');
    setMeterNumber('');
    setPhoneNumber('');
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden" style={{ background: 'var(--background)' }}>
      <PageTop />
      <div className="px-4 pt-2 pb-3 flex items-center gap-3 shrink-0">
        {true && (
          <button
            type="button"
            onClick={() => {
              if (step === 'success') reset();
              else if (step === 'confirm') setStep('detail');
              else reset();
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}
            aria-label="Back"
          >
            <ArrowLeft size={18} style={{ color: 'var(--foreground)' }} />
          </button>
        )}
        <h1 style={{ color: 'var(--foreground)', fontWeight: 800, fontSize: 20 }}>
          {step === 'success' ? 'Done' : step === 'confirm' ? 'Confirm' : activeItem?.label || 'Service'}
        </h1>
      </div>

      {apiError && (
        <div className="px-4 mb-2">
          <FeatureAlert
            reason={mapApiCodeToReason(apiError.code)}
            message={apiError.message}
            onDismiss={() => setApiError(null)}
          />
        </div>
      )}

      <div className="px-4 flex-1 min-h-0 overflow-y-auto overscroll-contain pb-6">
        {step === 'detail' && activeItem && activeService && (
          <div className="flex flex-col gap-4">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-5">
                    <div className="rounded-2xl p-3.5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                      <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--muted-foreground)' }}>Country</label>
                      <select
                        value={country}
                        onChange={(event) => handleCountryChange(event.target.value)}
                        className="w-full h-11 rounded-xl px-3 outline-none text-sm"
                        style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                      >
                        <option value="">Select country</option>
                        {marketCountries.map((item) => <option key={item.code} value={item.code.toUpperCase()}>{item.name}</option>)}
                      </select>
                      {!country && <p className="mt-2 text-[11px]" style={{ color: 'var(--muted-foreground)' }}>Choose your country to load the correct service providers and local currency.</p>}
                    </div>
                    {prefixMismatch && selectedProvider && (
                      <p
                        className="rounded-2xl px-3.5 py-2.5 text-[13px] leading-snug"
                        style={{
                          background: 'color-mix(in oklab, var(--warning, #F2C14E) 14%, var(--card))',
                          border: '1px solid color-mix(in oklab, var(--warning, #F2C14E) 35%, var(--border))',
                          color: 'var(--foreground)',
                        }}
                      >
                        This number is usually not on {selectedProvider}. You can still continue if it was
                        ported, or change the network at the top.
                      </p>
                    )}
                    <ServiceAmountInput
                      serviceId={activeService}
                      phoneNumber={phoneNumber}
                      setPhoneNumber={setPhoneNumber}
                      meterNumber={meterNumber}
                      setMeterNumber={setMeterNumber}
                      selectedAmount={selectedAmount}
                      setSelectedAmount={setSelectedAmount}
                      customAmount={customAmount}
                      setCustomAmount={setCustomAmount}
                      amountCurrency={localCurrency}
                      provider={selectedProvider}
                      providerImage={providerImage}
                      minLocalAmount={minLocalAmount}
                      liveVariations={liveVariations}
                      productCode={productCode}
                      onProductCode={setProductCode}
                      meterType={meterType}
                      onMeterType={setMeterType}
                      contactPhone={contactPhone}
                      setContactPhone={setContactPhone}
                      loadingVariations={loadingVariations}
                      onChangeProvider={() => setNetworkSheetOpen(true)}
                    />
                    {minLocalAmount != null && localAmountNum > 0 && localAmountNum < minLocalAmount && (
                      <p className="text-center" style={{ color: 'var(--destructive)', fontSize: 12 }}>
                        Minimum amount is {localCurrency} {minLocalAmount.toLocaleString()}
                      </p>
                    )}

                    <div
                      className="rounded-2xl p-3 mb-3"
                      style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
                    >
                      <p
                        style={{
                          color: 'var(--muted-foreground)',
                          fontSize: 11,
                          fontWeight: 600,
                          letterSpacing: '0.04em',
                          marginBottom: 8,
                        }}
                      >
                        PAY WITH
                      </p>
                      <div className="flex gap-2">
                        {(['USDT', 'USDC', 'BTC'] as const).map((sym) => {
                          const on = payAsset === sym;
                          const bal = balanceFor(sym);
                          return (
                            <button
                              key={sym}
                              type="button"
                              onClick={() => setPayAsset(sym)}
                              className="flex-1 rounded-xl py-2.5 px-1 flex flex-col items-center gap-0.5"
                              style={{
                                background: on
                                  ? 'color-mix(in oklab, var(--primary) 14%, var(--card))'
                                  : 'var(--secondary)',
                                border: on
                                  ? '1.5px solid var(--primary)'
                                  : '1.5px solid var(--border)',
                              }}
                            >
                              <span
                                style={{
                                  color: on ? 'var(--primary)' : 'var(--foreground)',
                                  fontSize: 13,
                                  fontWeight: 800,
                                }}
                              >
                                {sym}
                              </span>
                              <span style={{ color: 'var(--muted-foreground)', fontSize: 10, fontWeight: 500 }}>
                                {bal > 0
                                  ? bal >= 1
                                    ? bal.toLocaleString(undefined, { maximumFractionDigits: 2 })
                                    : bal.toLocaleString(undefined, { maximumFractionDigits: 6 })
                                  : '0'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <PaymentSummaryCard
                      provider={selectedProvider || ''}
                      serviceLabel={activeItem.label}
                      localAmount={localAmountStr}
                      localCurrency={localCurrency}
                      canPay={canPay()}
                      onPay={goConfirm}
                      paying={paying}
                    />
            </motion.div>
          </div>
        )}

        {step === 'confirm' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center pt-6 pb-8">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}
            >
              <Lock size={22} style={{ color: 'var(--foreground)' }} />
            </div>
            <h2 style={{ color: 'var(--foreground)', fontWeight: 800, fontSize: 20, marginBottom: 6 }}>Confirm payment</h2>
            <p style={{ color: 'var(--muted-foreground)', fontSize: 14, textAlign: 'center', marginBottom: 8 }}>
              {activeItem?.label} · {selectedProvider}
            </p>
            <p style={{ color: 'var(--primary)', fontWeight: 800, fontSize: 28, marginBottom: 6 }}>
              {(() => {
                try {
                  return new Intl.NumberFormat(undefined, {
                    style: 'currency',
                    currency: localCurrency,
                    maximumFractionDigits: 2,
                  }).format(localAmountNum);
                } catch {
                  return `${localCurrency} ${localAmountStr}`;
                }
              })()}
            </p>
            <p style={{ color: 'var(--muted-foreground)', fontSize: 12, marginBottom: 24 }}>
              To {customerRef} · debited from {payAsset} balance
            </p>
            <PinBoxes value={pin} onChange={setPin} error={pinError} length={6} />
            <motion.button
              type="button"
              whileTap={{ scale: paying ? 1 : 0.98 }}
              disabled={paying || pin.join('').length < 6}
              onClick={() => void submitPay()}
              className="w-full max-w-sm mt-8 py-4 rounded-full"
              style={{
                background: paying || pin.join('').length < 6 ? 'var(--muted)' : 'var(--primary)',
                color: paying || pin.join('').length < 6 ? 'var(--muted-foreground)' : 'var(--primary-foreground, #fff)',
                fontWeight: 700,
                fontSize: 16,
              }}
            >
              {paying ? 'Paying…' : 'Confirm & pay'}
            </motion.button>
          </motion.div>
        )}

        {step === 'success' && successInfo && (
          <ServicePaymentSuccess
            info={successInfo}
            onNewPayment={reset}
            onBackToHome={() => navigate('home')}
          />
        )}
      </div>

      {networkSheetOpen && (activeService === 'data' || activeService === 'airtime') && (
        <NetworkSheet
          open={networkSheetOpen}
          providers={billers.map((b) => ({ code: String(b.code || b.billerCode || ''), name: String(b.name || b.code || '') }))}
          currentCode={selectedBillerCode}
          onClose={() => setNetworkSheetOpen(false)}
          onPick={(code, name) => {
            setManualNetwork(true);
            setSelectedBillerCode(code);
            setSelectedProvider(name);
            setProviderImage(getCachedLogo(code) || null);
            setProductCode(null);
            setSelectedAmount(null);
            setCustomAmount('');
          }}
        />
      )}
      {networkSheetOpen && activeService && activeService !== 'data' && activeService !== 'airtime' && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center"
          style={{ background: 'rgba(0,0,0,0.55)' }}
          onClick={() => setNetworkSheetOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-[28px] px-4 pt-3 pb-10 max-h-[75vh] overflow-y-auto"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full mx-auto mb-4" style={{ background: 'var(--border)' }} />
            <h2 style={{ color: 'var(--foreground)', fontWeight: 800, fontSize: 18, marginBottom: 12 }}>
              Choose provider
            </h2>
            <ProviderSelector
              serviceId={activeService}
              billers={billers}
              onSelect={(name, code, meta) => {
                setSelectedBillerCode(code);
                setSelectedProvider(name);
                setProviderImage(meta?.image || getCachedLogo(code) || null);
                const m = meta?.minAmount != null ? Number(meta.minAmount) : NaN;
                setMinLocalAmount(Number.isFinite(m) && m > 0 ? m : null);
                setProductCode(null);
                setSelectedAmount(null);
                setCustomAmount('');
                setNetworkSheetOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
