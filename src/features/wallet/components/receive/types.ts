export interface NetworkInfo {
  name: string;
  label: string;
  color: string;
  estTime: string;
}

export const NETWORKS: Record<string, NetworkInfo> = {
  Bitcoin: { name: 'Bitcoin', label: 'BTC', color: 'var(--muted-foreground)', estTime: '10–30 min' },
  Ethereum: { name: 'Ethereum', label: 'ERC-20', color: 'var(--muted-foreground)', estTime: '3–5 min' },
  BASE: { name: 'BASE', label: 'Base', color: 'var(--muted-foreground)', estTime: '2–4 min' },
  BSC: { name: 'BNB Smart Chain', label: 'BEP-20', color: 'var(--muted-foreground)', estTime: '1–3 min' },
  Solana: { name: 'Solana', label: 'SPL', color: 'var(--muted-foreground)', estTime: '1–10 sec' },
  Tron: { name: 'Tron', label: 'TRC-20', color: 'var(--muted-foreground)', estTime: '1–2 min' },
};
