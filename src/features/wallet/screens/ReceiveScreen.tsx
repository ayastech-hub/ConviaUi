import { useState, useCallback, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Loader } from 'lucide-react';
import { type Asset } from '../../../shared/data/mockData';
import { useWalletAssets } from '../../../shared/hooks/useWalletAssets';
import { useTokenRegistry } from '../../../shared/hooks/useTokenRegistry';
import { useCurrency } from '../../../shared/context/CurrencyContext';
import { useAuth } from '../../../shared/context/AuthContext';
import { NETWORKS } from '../components/receive/types';
import { ReceiveTokenList } from '../components/receive/ReceiveTokenList';
import { ReceiveSelectors } from '../components/receive/ReceiveSelectors';
import { ReceiveQRCard } from '../components/receive/ReceiveQRCard';
import { RequestAmountToggle } from '../components/receive/RequestAmountToggle';
import { ReceiveAddressCard } from '../components/receive/ReceiveAddressCard';
import { ReceiveInfoGrid } from '../components/receive/ReceiveInfoGrid';
import { AssetDropdown } from '../components/receive/AssetDropdown';
import { NetworkDropdown } from '../components/receive/NetworkDropdown';
import { fetchDepositInfo } from '../../../shared/api/wallet';
import { resolveChain } from '../../../shared/utils/chains';
import { ApiError } from '../../../shared/api/types';
import { FeatureAlert, mapApiCodeToReason } from '../../../shared/components/FeatureAlert';
import { PageTop } from '../../../shared/components/PageTop';
import { BackButton } from '../../../shared/components/BackButton';
import { PageHeader } from '../../../shared/components/PageHeader';

interface ReceiveScreenProps {
  goBack: () => void;
}

export function ReceiveScreen({ goBack }: ReceiveScreenProps) {
  const { format } = useCurrency();
  const { assets: tokenList, loading: regLoading } = useWalletAssets();
  const { chainKeysForSymbol } = useTokenRegistry();
  const { chains } = useTokenRegistry();
  const { userId, status } = useAuth();
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [network, setNetwork] = useState('');
  const [networkOpen, setNetworkOpen] = useState(false);
  const [assetOpen, setAssetOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [requestEnabled, setRequestEnabled] = useState(false);
  const [requestAmount, setRequestAmount] = useState('');
  const [address, setAddress] = useState('');
  const [loadingAddr, setLoadingAddr] = useState(false);
  const [error, setError] = useState<{ code?: string; message?: string } | null>(null);

  // Prefer registry deposit chains; fall back to asset.chains labels
  const depositNetworks = useMemo(() => {
    if (!asset) return [] as string[];
    const keys = chainKeysForSymbol(asset.symbol, 'deposit');
    const supported = keys.flatMap((key) => {
      try { return [resolveChain(key).chainKey]; } catch { return []; }
    });
    if (supported.length) return supported;
    return (asset.chains || []).flatMap((chain) => {
      try { return [resolveChain(chain).chainKey]; } catch { return []; }
    });
  }, [asset, chainKeysForSymbol]);

  const netInfo = NETWORKS[network] || {
    name: network || 'Network',
    label: network || '—',
    color: 'var(--muted-foreground)',
    estTime: '—',
  };

  const loadAddress = useCallback(async () => {
    if (!userId || !selectedAsset || !asset) return;
    setLoadingAddr(true);
    setError(null);
    setAddress('');
    let chainKey: string;
    try {
      chainKey = resolveChain(network).chainKey;
    } catch {
      setError({ message: 'This network is not supported for receiving this asset.' });
      setLoadingAddr(false);
      return;
    }
    try {
      const info = await fetchDepositInfo(userId, asset.symbol, chainKey);
      if (info.depositRouteDisabled || !info.address) {
        setError({ message: 'Receiving this asset on the selected network is currently unavailable.' });
        return;
      }
      setAddress(info.address);
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      setError(apiError
        ? { code: apiError.code, message: apiError.body?.message || apiError.message }
        : { message: 'Could not load the receive address for this asset and network.' });
    } finally {
      setLoadingAddr(false);
    }
  }, [userId, selectedAsset, asset, network]);

  useEffect(() => {
    void loadAddress();
  }, [loadAddress]);

  const handleAssetChange = useCallback((a: Asset) => {
    setAddress('');
    setError(null);
    setAsset(a);
    const keys = chainKeysForSymbol(a.symbol, 'deposit');
    setNetwork(keys[0] || a.chains[0] || '');
  }, [chainKeysForSymbol]);

  const handleCopy = useCallback(async () => {
    if (!address) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError({ message: 'Could not copy the address. Select and copy it manually.' });
    }
  }, [address]);

  const handleShare = useCallback(async () => {
    if (!address || !asset) return;
    try {
      if (!navigator.share) throw new Error('Sharing unavailable');
      await navigator.share({ title: `Convia ${asset.symbol} address`, text: address });
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch {
      setError({ message: 'Sharing is unavailable on this device. Copy the address instead.' });
    }
  }, [address, asset]);

  const amountNum = parseFloat(requestAmount) || 0;
  const usdValue = amountNum * (asset?.price || 0);

  if (!selectedAsset || !asset) {
    if (regLoading && tokenList.length === 0) {
      return (
        <div className="flex flex-col h-full items-center justify-center" style={{ background: 'var(--background)' }}>
          <Loader className="animate-spin mb-3" style={{ color: 'var(--muted-foreground)' }} />
          <p style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>Loading supported tokens…</p>
        </div>
      );
    }
    return (
      <ReceiveTokenList
        assets={tokenList}
        goBack={goBack}
        onSelect={(a) => {
          setAsset(a);
          const keys = chainKeysForSymbol(a.symbol, 'deposit');
          setNetwork(keys[0] || a.chains[0] || '');
          setSelectedAsset(a);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-full relative" style={{ background: 'var(--background)' }}>
      <PageTop />

      <PageHeader
        title={`Receive ${asset.symbol}`}
        subtitle={address ? 'Live custodial address · QR on device' : 'Select network'}
        leading={
          <BackButton
            onClick={() => {
              setSelectedAsset(null);
              setAddress('');
            }}
          />
        }
        className="mb-1"
      />

      <div className="flex-1 overflow-y-auto px-5 pb-6">
        {status === 'anonymous' && (
          <FeatureAlert reason="generic" message="Sign in to load your real deposit address." />
        )}
        {error && <FeatureAlert reason={mapApiCodeToReason(error.code)} message={error.message} detail={error.code} />}

        <ReceiveSelectors
          asset={asset}
          network={network}
          netInfo={netInfo}
          onOpenAsset={() => setAssetOpen(true)}
          onOpenNetwork={() => setNetworkOpen(true)}
          onChangeToken={() => setSelectedAsset(null)}
        />

        {loadingAddr ? (
          <div className="flex justify-center py-12">
            <Loader className="animate-spin" style={{ color: 'var(--muted-foreground)' }} />
          </div>
        ) : (
          address ? (
            <>
              <ReceiveQRCard
                asset={asset}
                network={network}
                netInfo={netInfo}
                address={address}
                requestEnabled={requestEnabled}
                requestAmount={requestAmount}
                amountNum={amountNum}
              />
              <RequestAmountToggle
                enabled={requestEnabled}
                onToggle={() => setRequestEnabled((v) => !v)}
                requestAmount={requestAmount}
                setRequestAmount={setRequestAmount}
                assetSymbol={asset.symbol}
                amountNum={amountNum}
                usdValue={usdValue}
                format={format}
              />
              <ReceiveAddressCard
                asset={asset}
                address={address}
                netInfo={netInfo}
                copied={copied}
                shared={shared}
                onCopy={handleCopy}
                onShare={handleShare}
              />
              <ReceiveInfoGrid netInfo={netInfo} />
            </>
          ) : (
            <div className="rounded-2xl p-4 mt-4 text-center" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>Receive address unavailable</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--muted-foreground)' }}>A verified address for this exact asset and network is not available. No QR code will be generated.</p>
            </div>
          )
        )}
      </div>

      <NetworkDropdown
        open={networkOpen}
        networks={depositNetworks}
        selected={network}
        onSelect={setNetwork}
        onClose={() => setNetworkOpen(false)}
      />
      <AssetDropdown
        open={assetOpen}
        assets={tokenList}
        selected={asset}
        onSelect={handleAssetChange}
        onClose={() => setAssetOpen(false)}
      />
    </div>
  );
}
