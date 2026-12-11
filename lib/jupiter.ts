import "server-only";
import { USDC } from "./types";

// A free key from portal.jup.ag raises the rate limit; without one the public endpoint is used.
const KEY = process.env.JUPITER_API_KEY?.trim();
const BASE = KEY ? "https://api.jup.ag/swap/v1" : "https://lite-api.jup.ag/swap/v1";

/** A live quote: dollars for selling, "no-route" when nobody is buying, null when we couldn't ask. */
export type Quote = number | "no-route" | null;

const cache = new Map<string, { until: number; value: Promise<Quote> }>();

/** What selling this many tokens for USDC would pay right now. Asks for a price only: nothing is traded. */
export function sellQuote(mint: string, tokens: number, decimals: number): Promise<Quote> {
  if (mint === USDC) return Promise.resolve(tokens);
  const raw = tokens * 10 ** decimals;
  if (!(raw >= 1) || raw > 1.8e19) return Promise.resolve(null);
  // Three significant digits, so tiny price ticks still share a cached quote.
  const digits = Math.max(0, Math.floor(Math.log10(raw)) - 2);
  const amount = BigInt(Math.max(1, Math.round(raw / 10 ** digits))) * BigInt(10) ** BigInt(digits);
  const scale = raw / Number(amount);
  const url = `${BASE}/quote?inputMint=${mint}&outputMint=${USDC}&amount=${amount}&slippageBps=100`;
  const now = Date.now();
  let hit = cache.get(url);
  if (!hit || hit.until < now) {
    if (cache.size > 500) cache.clear();
    hit = { until: now + 60_000, value: ask(url) };
    cache.set(url, hit);
    hit.value.then((v) => { if (v === null) cache.delete(url); });
  }
  return hit.value.then((v) => (typeof v === "number" ? v * scale : v));
}

/** The same quote, checked when it pays well under the `listed` value. In a real market a bigger sale never pays more per
 *  token, so if one ten times bigger would, the router has found a bad path for the small one. We then use the bigger one's rate. */
export async function fairQuote(mint: string, tokens: number, decimals: number, listed: number): Promise<Quote> {
  const q = await sellQuote(mint, tokens, decimals);
  if (typeof q !== "number" || q >= listed * 0.8) return q;
  const big = await sellQuote(mint, tokens * 10, decimals);
  return typeof big === "number" ? Math.max(q, big / 10) : q;
}

// Stay under the service's own limit: wait briefly for a slot, and give up rather than get blocked.
const PER_MINUTE = KEY ? 55 : 80;
let sent: number[] = [];
async function slot(): Promise<boolean> {
  for (let waited = 0; waited <= 6000; waited += 500) {
    const now = Date.now();
    sent = sent.filter((t) => t > now - 60_000);
    if (sent.length < PER_MINUTE) { sent.push(now); return true; }
    await new Promise((f) => setTimeout(f, 500));
  }
  return false;
}
const headers: Record<string, string> = KEY ? { "x-api-key": KEY } : {};

const NO_BUYER = ["NO_ROUTES_FOUND", "COULD_NOT_FIND_ANY_ROUTE", "TOKEN_NOT_TRADABLE"];

/** An unsigned sale of `amount` raw tokens by `owner`, for simulation only. Null when we couldn't ask. */
export async function swapTransaction(mint: string, amount: bigint, owner: string): Promise<{ transaction: string; out: number } | "no-route" | null> {
  if (mint === USDC || !(await slot())) return null;
  const q = await fetch(`${BASE}/quote?inputMint=${mint}&outputMint=${USDC}&amount=${amount}&slippageBps=1000`, { cache: "no-store", headers, signal: AbortSignal.timeout(5000) });
  const quoteResponse = await q.json();
  if (NO_BUYER.includes(quoteResponse.errorCode)) return "no-route";
  if (!q.ok || !quoteResponse.outAmount || !(await slot())) return null;
  const s = await fetch(`${BASE}/swap`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({ quoteResponse, userPublicKey: owner, wrapAndUnwrapSol: true }),
  });
  const { swapTransaction: transaction } = await s.json();
  return transaction ? { transaction, out: Number(quoteResponse.outAmount) / 1e6 } : null;
}

async function ask(url: string): Promise<Quote> {
  if (!(await slot())) return null;
  try {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000), headers });
    const body = await r.json();
    if (r.ok) { const out = Number(body.outAmount) / 1e6; return Number.isFinite(out) ? out : null; }
    return NO_BUYER.includes(body.errorCode) ? "no-route" : null;
  } catch { return null; }
}
