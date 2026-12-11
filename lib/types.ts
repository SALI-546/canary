import type { Signals, Verdict } from "./verdict";

export type Token = {
  address: string;
  name: string;
  symbol: string;
  image: string | null;
  createdAt: string | null;
  dex: string | null;
  pool: string | null;
  price: number | null;
  volume24: number | null;
  spark: number[]; // price path over 24h, rebuilt from the change percentages
  signals: Signals;
  verdict: Verdict;
};
export type Trade = { id: string; kind: "buy" | "sell"; usd: number; at: string; tx: string; wallet: string };
export type Detail = Token & {
  links: { label: string; href: string }[];
  graduation: number | null;
  graduated: boolean;
  fdv: number | null;
  changes: (number | null)[]; // 5m, 1h, 6h, 24h
  day: { buys: number; sells: number; buyers: number; sellers: number } | null;
  split: number[] | null; // supply held by wallets 1-10, 11-20, 21-40, rest
  trades: Trade[] | null; // null = we couldn't ask
};
export const ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export type Candle = [number, number, number, number, number, number]; // time, open, high, low, close, volume
export type Holding = { token: Token; amount: number; value: number | null; cash: number | null };
export type WalletReport = { holdings: Holding[]; total: number };
export const TEST_SIZES = [100, 1000, 10_000, 50_000] as const;
export const MAX_TEST = 1_000_000;
export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const WSOL = "So11111111111111111111111111111111111111112";
export const VIEWS = ["new", "trending", "gainers", "busiest"] as const;
export type View = (typeof VIEWS)[number];
/** `original` is the one CoinGecko itself lists under that name. `elsewhere` is set when that coin isn't on Solana at all. */
export type SearchReport = { original: Token | null; elsewhere: string | null; others: Token[] };
export type Suggestion = { original?: boolean; address: string; name: string; symbol: string; image: string | null; pool: number | null };
export type Market = { sol: number | null; change: number | null };
export type ExitResult = { usd: number; cash: number | null; status: "ok" | "no-route" | "too-big" | "unavailable" };
export type Proof =
  | { status: "ok"; wallet: string; slot: number; listed: number; quoted: number; executed: number }
  | { status: "no-wallet" | "no-route" | "inconclusive" | "unavailable" };
