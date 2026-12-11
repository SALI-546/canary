// Turns CoinGecko's raw trust signals into one plain-English sentence.
// Rule: a missing value is never treated as good news.

/** Saved with every recorded verdict. 1: first version. 2: issuer controls alone don't make an official token dangerous.
 *  3: two other serious problems still do, and a token nobody will buy is never clean.
 *  4: a crowd of identical wallets is a trap, and only tokens CoinGecko verified or lists can be clean.
 *  5: clean needs a sale we could price, a day of trading, a top 10 under 45% and a trust score that isn't low.
 *     An official token is no longer judged on one quiet pool. */
export const RULES = 5;

export type Level = "red" | "amber" | "green";
export type YesNo = "yes" | "no" | null; // null = CoinGecko has not checked yet

export type Signals = {
  ageMin: number | null;
  liquidity: number | null;
  allPools?: boolean; // the figure adds up every pool of an official token, not just its main one
  onCurve: boolean; // still on a launchpad bonding curve
  mint: YesNo;
  freeze: YesNo;
  honeypot: boolean | null;
  top10: number | null;
  holders: number | null;
  clones: boolean; // thirty of the top forty wallets hold the same amount, to the token
  dev: number | null;
  verified: boolean;
  listed: boolean; // has its own CoinGecko page, beyond just trading somewhere
  score: number | null;
  nsfw: boolean;
  buys: number | null; // last hour
  sells: number | null;
  traders: number | null;
  changeH1: number | null;
  changeH24: number | null;
  /** Live sell test: share of the listed price you would really get, 0 to 1. Null: we asked and got no answer. Absent: not asked. */
  exit?: number | null;
};

export type Verdict = {
  level: Level;
  lead: string;
  sentence: string;
  reasons: string[];
  good: string[];
  unknown: string[];
};

// weight: 3 = red on its own, 2 = serious, 1 = worth knowing
type Flag = { weight: 1 | 2 | 3; clause: string; reason: string };

export function usd(n: number): string {
  if (n > 0 && n < 1) return "under $1";
  if (n < 1000) return `$${Math.round(n)}`;
  if (n < 999_500) return `$${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`;
  if (n < 999_500_000) return `$${(n / 1e6).toFixed(n < 99_950_000 ? 1 : 0)}M`;
  return `$${(n / 1e9).toFixed(1)}B`;
}

const pct = (n: number) => `${Math.round(n)}%`;
/** How the "what we can't see" line about the pool starts. Lists read it to hide a figure we don't believe. */
export const POOL = "Money in the pool";
const DAY = 1440; // minutes

export function judge(s: Signals): Verdict {
  const flags: Flag[] = [];
  const good: string[] = [];
  const unknown: string[] = [];
  const add = (weight: Flag["weight"], clause: string, reason: string) =>
    flags.push({ weight, clause, reason });

  const newborn = s.ageMin !== null && s.ageMin < 15;
  // Verified assets that are widely held, or listed on CoinGecko with real money behind them, keep issuer
  // controls by design: wrapped BTC, dollars, tokenized stocks. Those controls alone don't make them dangerous.
  const score = s.score === null ? null : Math.round(s.score); // figures are rounded first: a level has to match the one we print
  const established =
    s.verified && ((s.holders ?? 0) > 100_000 || ((s.holders ?? 0) > 10_000 && (s.liquidity ?? 0) > 250_000) || (s.listed && (s.liquidity ?? 0) >= 10_000));

  if (s.honeypot === true)
    add(3, "you can buy it but you can't sell it", "This is a honeypot: buyers can't sell.");
  else if (s.honeypot === null) unknown.push("Trap check (honeypot): CoinGecko has no result.");

  // The money actually available to sell into.
  // A pool minutes old reporting millions is priced off its own token, not real money.
  const implausible = !s.allPools && s.ageMin !== null && s.ageMin < 60 && (s.liquidity ?? 0) > 500_000;
  const liq = implausible ? null : s.liquidity;
  const where = s.allPools ? "across its pools" : "in the pool";
  const holds = s.allPools ? "All its pools together hold" : "The pool holds";
  if (liq === null || (newborn && liq <= 0)) unknown.push(`${POOL}: ${implausible ? "the reported figure is not believable" : "not measured yet"}.`);
  else if (!s.onCurve && liq < 1000)
    add(3, liq < 1 ? `there's no money left ${where}` : `there's only ${usd(liq)} ${where}`,
      `${holds} ${usd(Math.max(liq, 0))}. Whatever price the chart shows, you can't cash out at it.`);
  else if (liq < 1000)
    add(2, `there's only ${usd(liq)} ${where}`, `${holds} only ${usd(liq)}. A small sale would move the price a lot.`);
  else if (liq < 5000)
    add(s.onCurve ? 1 : 2, `there's only ${usd(liq)} ${where}`, `${holds} only ${usd(liq)}. You may struggle to sell.`);
  else if (liq < 25_000)
    add(1, `there's only ${usd(liq)} ${where}`, `${holds} ${usd(liq)}. That is small: a big sale would move the price.`);
  else good.push(`${usd(liq)} ${where}.`);

  if (s.dev === null) unknown.push("Developer holdings: not reported yet.");
  else if (s.dev > 100) unknown.push("Developer holdings: the reported figure is inconsistent.");
  else if (Math.round(s.dev) >= 50)
    add(3, `the developer holds ${pct(s.dev)} of it`, `The developer alone holds ${pct(s.dev)} of the supply.`);
  else if (Math.round(s.dev) >= 20)
    add(2, `the developer holds ${pct(s.dev)} of it`, `The developer alone holds ${pct(s.dev)} of the supply.`);
  else if (Math.round(s.dev) >= 10)
    add(1, `the developer still holds ${pct(s.dev)}`, `The developer still holds ${pct(s.dev)} of the supply.`);
  else good.push(`The developer holds ${s.dev < 1 ? "under 1%" : pct(s.dev)}.`);

  // A very new token's listed price lags its real one, so the test only counts after 15 minutes.
  if (s.exit != null && !newborn) {
    const paid = Math.round(s.exit * 100), got = `$${paid}`;
    if (s.exit === 0)
      add(established ? 2 : 3, "we can't find a buyer for $100 of it", "We asked for a live sale price for $100 of this token and no buyer came up.");
    else if (paid < 50)
      add(3, paid < 1 ? "$100 of it sells for less than $1" : `$100 of it sells for only ${got}`, `We asked for a live sale price: $100 of this token would pay ${paid < 1 ? "less than $1" : got}.`);
    else if (paid < 80) add(2, `$100 of it sells for only ${got}`, `We asked for a live sale price: $100 of this token would pay ${got}.`);
    else if (paid > 125)
      add(1, "its listed price doesn't match what it sells for", `We asked for a live sale price: $100 of this token would pay ${got}. The listed price looks out of date.`);
    else if (paid >= 95) good.push("It sells for close to its listed price.");
  } else if (s.exit === null && !newborn) unknown.push("Sell test: we couldn't get a live sale price just now.");

  if (s.mint === "yes") {
    if (established)
      add(1, "the issuer can create more tokens", "The issuer can still create tokens. That is normal for wrapped or tokenized assets, but you are trusting them.");
    else
      add((liq ?? Infinity) < 5000 ? 3 : 2, "the team can create unlimited new tokens", "The team can create unlimited new tokens (mint authority is on).");
  } else if (s.mint === "no") good.push("Nobody can create more tokens.");
  else unknown.push("Extra supply: not checked yet.");

  if (s.freeze === "yes")
    add(established ? 1 : 2, "the team can lock your tokens", "The team can lock tokens inside your wallet (freeze authority is on).");
  else if (s.freeze === "no") good.push("Nobody can lock your tokens.");
  else unknown.push("Token locks: not checked yet.");

  if (s.top10 === null) unknown.push("Holder concentration: not reported yet.");
  else if (s.top10 > 100) unknown.push("Holder concentration: the reported figure is inconsistent.");
  else {
    // Rounded first, so the sentence and the level can never disagree about the same figure.
    const top = Math.round(s.top10);
    const who = established ? " On an official token these are often exchanges, pools or the issuer, so check who they are." : "";
    if (top > 90)
      add(established ? 2 : 3, `the top 10 wallets hold ${top}%`, `The top 10 wallets hold ${top}%.${who || " One of them selling can crash it."}`);
    else if (top >= 60)
      add(2, `the top 10 wallets hold ${top}%`, `Ownership is concentrated: the top 10 wallets hold ${top}%.${who}`);
    else if (top >= 45)
      add(1, `the top 10 wallets hold ${top}%`, `The top 10 wallets hold ${top}%.${who}`);
    else if (!s.clones) good.push(`The top 10 wallets hold ${top < 1 ? "under 1%" : `only ${top}%`}.`);
  }

  // Scam factories hand thousands of their own wallets the same amount, so ownership looks beautifully spread out.
  if (s.clones && !s.verified && !s.listed)
    add(3, "its owners look fake: 30 top wallets hold the exact same amount",
      "Thirty of its top wallets hold the exact same amount. That usually means one person made them all, to look like a crowd.");

  // Price damage: report the worse of the two windows.
  const h1 = s.changeH1 ?? 0;
  const h24 = s.changeH24 ?? 0;
  const drop = Math.min(h1, h24);
  if (drop <= -25) {
    const when = (s.ageMin ?? Infinity) < 60 ? "already" : h1 <= h24 ? "this hour" : "today";
    const txt = when === "already" ? `the price is already down ${pct(-drop)}` : `the price is down ${pct(-drop)} ${when}`;
    add(drop <= -80 ? 3 : drop <= -50 ? 2 : 1, txt, `${txt[0].toUpperCase()}${txt.slice(1)}.`);
  }
  if (s.changeH24 === null) unknown.push("Price over the last day: not reported yet.");

  // These two read one pool's last hour. An official token trades in many pools, and its main one can simply be quiet.
  const trades = (s.buys ?? 0) + (s.sells ?? 0);
  if (!established && s.traders !== null && s.traders > 0 && s.traders <= 3 && trades >= 12)
    add(2, `just ${s.traders} wallet${s.traders > 1 ? "s" : ""} made all ${trades} trades`,
      `${trades} trades in the last hour came from just ${s.traders} wallet${s.traders > 1 ? "s" : ""}. The activity may be staged.`);
  if (!established && (s.buys ?? 0) >= 15 && s.sells === 0)
    add(2, `${s.buys} buys and not one sell`, `${s.buys} buys and zero sells in the last hour. Make sure selling works.`);
  if ((s.traders ?? 0) >= 50) good.push(`${s.traders} different wallets traded it in the last hour.`);

  if (s.nsfw) add(1, "it's flagged as not safe for work", "Flagged as not safe for work.");
  if (s.ageMin !== null && s.ageMin < DAY) {
    const m = Math.max(1, Math.floor(s.ageMin));
    const age = m < 60 ? `${m} minute${m > 1 ? "s" : ""}` : `${Math.floor(m / 60)} hour${m >= 120 ? "s" : ""}`;
    // The date is the pool's. For a token CoinGecko already knows, that isn't the token's own age.
    if (s.verified || s.listed) add(1, `its main pool opened only ${age} ago`, `Its main pool opened only ${age} ago, so trading there has no track record.`);
    else add(1, `it's only ${age} old`, `It's only ${age} old, so it has no track record.`);
  }
  if (s.ageMin === null) unknown.push("Age: we can't date its main pool.");
  if (score === null) unknown.push("CoinGecko trust score: not reported yet.");
  if (score !== null && score < 40 && !newborn)
    add(1, "its trust score is low", `CoinGecko trust score is ${score} out of 100${s.verified ? "." : ", and it isn't verified."}`);
  else if (!s.verified && !s.listed && (s.ageMin ?? 0) >= 360)
    add(1, "CoinGecko hasn't verified it", "CoinGecko hasn't verified this token, so nobody vouches for who made it.");
  else if (!s.verified && s.listed && score !== null && score < 60 && !newborn)
    add(1, "CoinGecko hasn't verified it", `CoinGecko lists this token but hasn't verified it, and its trust score is only ${score} out of 100.`);

  flags.sort((a, b) => b.weight - a.weight); // stable: keeps rule order within a weight
  const serious = flags.filter((f) => f.weight === 2).length;
  const deal = flags.some((f) => f.weight === 3);

  // Asked and unanswered is not a pass. Lists that never asked leave it absent.
  const paid = s.exit == null ? null : Math.round(s.exit * 100);
  const sells = s.exit === undefined || (paid !== null && paid >= 80 && paid <= 125);
  const vouched = s.verified ? (score ?? 0) >= 40 : s.listed && (score ?? 0) >= 60;
  const clean =
    serious === 0 && s.mint === "no" && s.freeze === "no" &&
    s.top10 !== null && Math.round(s.top10) < 45 && s.dev !== null && Math.round(s.dev) < 10 &&
    (liq ?? 0) >= 25_000 && (s.ageMin ?? 0) >= DAY && s.changeH24 !== null && drop > -25 &&
    sells && !s.nsfw && vouched;

  const level: Level = deal || serious >= 2 ? "red" : clean ? "green" : "amber";
  const reasons = flags.map((f) => f.reason);
  const c = flags.map((f) => f.clause);

  if (level === "red") {
    const two = c[1] ? `${c[0]}, and ${c[1]}` : c[0];
    return { level, lead: "Don't touch", sentence: `${two}.`, reasons, good, unknown };
  }
  if (level === "green")
    return {
      level, lead: "Looks clean",
      sentence: `nobody can create more or lock yours, there's ${usd(liq!)} ${where}, and ownership is spread out.`,
      reasons, good, unknown,
    };
  if (serious === 0 && newborn)
    return {
      level, lead: "Too early to tell",
      sentence: `${c.slice(0, 2).join(", and ")}.`,
      reasons, good, unknown,
    };
  const plus = s.mint === "no" && s.freeze === "no" ? "nobody can create more or lock yours" : (liq ?? 0) >= 25_000 ? `there's ${usd(liq!)} ${where}` : null;
  const worry = c[0] ?? (s.exit === null && !newborn ? "we couldn't test a sale just now" : unknown.length ? "key safety data is missing" : "it doesn't pass every check");
  return { level, lead: established ? "Know the catch" : "Risky", sentence: `${plus ? `${plus}, but ` : ""}${worry}.`, reasons, good, unknown };
}
