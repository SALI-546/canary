import { usd, type Level, type Signals, type Verdict } from "./verdict";

export type Check = { q: string; a: string; tone: Level | "none" };

/** The questions a normal person would ask, with short answers. Thresholds mirror verdict.ts. */
export function checks(s: Signals, v: Verdict): Check[] {
  const unclear = (k: string) => v.unknown.some((u) => u.startsWith(k));
  const none = (q: string, a = "Unknown"): Check => ({ q, a, tone: "none" });
  const share = (q: string, n: number | null, key: string, amber: number, red: number): Check =>
    n === null || unclear(key) ? none(q) : { q, a: `${n < 1 && n > 0 ? "<1" : Math.round(n)}%`, tone: n >= red ? "red" : n >= amber ? "amber" : "green" };
  const power = (q: string, x: Signals["mint"]): Check =>
    x === null ? none(q) : x === "yes" ? { q, a: "Yes", tone: "amber" } : { q, a: "No", tone: "green" };
  return [
    s.liquidity === null || unclear("Liquidity") ? none("Money in the pool")
      : { q: "Money in the pool", a: usd(Math.max(0, s.liquidity)), tone: s.liquidity < 1000 ? "red" : s.liquidity < 25_000 ? "amber" : "green" },
    power("Can the team create more?", s.mint),
    power("Can the team lock yours?", s.freeze),
    share("Held by the top 10 wallets", s.top10, "Holder", 45, 90),
    s.top10 === null ? none("Owners with identical amounts?") : { q: "Owners with identical amounts?", a: s.clones ? "Yes" : "No", tone: !s.clones ? "green" : s.verified || s.listed ? "none" : "red" },
    share("Held by the developer", s.dev, "Developer", 10, 50),
    s.honeypot === null ? none("Known trap (honeypot)?", "No data") : { q: "Known trap (honeypot)?", a: s.honeypot ? "Yes" : "No", tone: s.honeypot ? "red" : "green" },
    s.score === null ? none("CoinGecko trust score") : { q: "CoinGecko trust score", a: `${Math.round(s.score)}/100`, tone: s.score < 40 ? "amber" : s.score >= 60 ? "green" : "none" },
  ];
}
