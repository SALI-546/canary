import { POOL, usd, type Level, type Signals, type Verdict } from "./verdict";

export type Check = { q: string; a: string; tone: Level | "none" };

/** The questions a normal person would ask, with short answers. Thresholds mirror verdict.ts. */
export function checks(s: Signals, v: Verdict): Check[] {
  const unclear = (k: string) => v.unknown.some((u) => u.startsWith(k));
  const none = (q: string, a = "Unknown"): Check => ({ q, a, tone: "none" });
  const share = (q: string, n: number | null, key: string, amber: number, red: number): Check =>
    n === null || unclear(key) ? none(q) : { q, a: `${n < 1 && n > 0 ? "<1" : Math.round(n)}%`, tone: Math.round(n) >= red ? "red" : Math.round(n) >= amber ? "amber" : "green" };
  // Rounded first, like in verdict.ts, so a colour never disagrees with the figure beside it.
  const paid = s.exit == null ? 0 : Math.round(s.exit * 100), score = s.score === null ? 0 : Math.round(s.score);
  const power = (q: string, x: Signals["mint"]): Check =>
    x === null ? none(q) : x === "yes" ? { q, a: "Yes", tone: "amber" } : { q, a: "No", tone: "green" };
  return [
    ((q: string): Check => s.liquidity === null || unclear(POOL) ? none(q)
      : { q, a: usd(Math.max(0, s.liquidity)), tone: s.liquidity < 1000 ? "red" : s.liquidity < 25_000 ? "amber" : "green" })(s.allPools ? "Money across its pools" : POOL),
    power("Can the team create more?", s.mint),
    power("Can the team lock yours?", s.freeze),
    share("Held by the top 10 wallets", s.top10, "Holder", 45, 90),
    s.top10 === null ? none("Owners with identical amounts?") : { q: "Owners with identical amounts?", a: s.clones ? "Yes" : "No", tone: !s.clones ? "green" : s.verified || s.listed ? "none" : "red" },
    share("Held by the developer", s.dev, "Developer", 10, 50),
    s.exit === undefined ? null : s.exit === null ? none("Sells near its listed price?", "No answer")
      : { q: "Sells near its listed price?", a: paid > 125 ? "Well above" : paid >= 80 ? "Yes" : s.exit > 0 ? "No" : "No buyer", tone: paid > 125 ? "amber" : paid >= 80 ? "green" : paid >= 50 ? "amber" : "red" },
    s.honeypot === null ? none("Known trap (honeypot)?", "No data") : { q: "Known trap (honeypot)?", a: s.honeypot ? "Yes" : "No", tone: s.honeypot ? "red" : "green" },
    s.score === null ? none("CoinGecko trust score") : { q: "CoinGecko trust score", a: `${score}/100`, tone: score < 40 ? "amber" : score >= 60 ? "green" : "none" },
  ].filter((c): c is Check => c !== null);
}
