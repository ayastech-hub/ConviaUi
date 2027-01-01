export interface NetworkInfo {
  name: string;
  label: string;
  color: string;
  estTime: string;
}

const NETWORK_INFO: Record<string, NetworkInfo> = {
  bitcoin: { name: 'Bitcoin', label: 'BTC', color: 'var(--muted-foreground)', estTime: 'Network-dependent' },
  'bitcoin-testnet': { name: 'Bitcoin Testnet', label: 'BTC', color: 'var(--muted-foreground)', estTime: 'Test network' },
  ethereum: { name: 'Ethereum', label: 'ERC-20', color: 'var(--muted-foreground)', estTime: 'Network-dependent' },
  sepolia: { name: 'Ethereum Sepolia', label: 'ERC-20', color: 'var(--muted-foreground)', estTime: 'Test network' },
  base: { name: 'Base', label: 'Base', color: 'var(--muted-foreground)', estTime: 'Network-dependent' },
  bnb: { name: 'BNB Smart Chain', label: 'BEP-20', color: 'var(--muted-foreground)', estTime: 'Network-dependent' },
  polygon: { name: 'Polygon', label: 'Polygon', color: 'var(--muted-foreground)', estTime: 'Network-dependent' },
  solana: { name: 'Solana', label: 'SPL', color: 'var(--muted-foreground)', estTime: 'Network-dependent' },
  'solana-devnet': { name: 'Solana Devnet', label: 'SPL', color: 'var(--muted-foreground)', estTime: 'Test network' },
  tron: { name: 'Tron', label: 'TRC-20', color: 'var(--muted-foreground)', estTime: 'Network-dependent' },
  nile: { name: 'TRON Nile', label: 'TRC-20', color: 'var(--muted-foreground)', estTime: 'Test network' },
  ton: { name: 'TON', label: 'TON', color: 'var(--muted-foreground)', estTime: 'Network-dependent' },
  'ton-testnet': { name: 'TON Testnet', label: 'TON', color: 'var(--muted-foreground)', estTime: 'Test network' },
};

export const NETWORKS: Record<string, NetworkInfo> = {
  ...NETWORK_INFO,
  Bitcoin: NETWORK_INFO.bitcoin,
  Ethereum: NETWORK_INFO.ethereum,
  BASE: NETWORK_INFO.base,
  BSC: NETWORK_INFO.bnb,
  Solana: NETWORK_INFO.solana,
  Tron: NETWORK_INFO.tron,
};
