import "server-only";
import { check, prices } from "./coingecko";
import { rpc } from "./rpc";
import { fairQuote } from "./jupiter";
import type { WalletReport } from "./types";

const PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];
const MAX_PRICED = 300;
const MAX_CHECKED = 20;

type Account = { account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null; decimals: number } } } } } };

async function accounts(owner: string, programId: string): Promise<Account[]> {
  return (await rpc("getTokenAccountsByOwner", [owner, { programId }, { encoding: "jsonParsed" }])).value;
}

const cache = new Map<string, { until: number; value: Promise<WalletReport> }>();

/** Kept for a minute, so several people opening the same example share one report. */
export function walletReport(owner: string): Promise<WalletReport> {
  const now = Date.now(), hit = cache.get(owner);
  if (hit && hit.until > now) return hit.value;
  if (cache.size > 200) cache.clear();
  const value = build(owner);
  cache.set(owner, { until: now + 60_000, value });
  // A report without a single quote means we couldn't ask, so the next visit tries again.
  value.then((r) => { if (r.holdings.length && r.holdings.every((h) => h.cash === null)) cache.delete(owner); }, () => cache.delete(owner));
  return value;
}

/** Public balances only. Nothing is signed, and nothing is written to disk. */
async function build(owner: string): Promise<WalletReport> {
  const all = (await Promise.all(PROGRAMS.map((p) => accounts(owner, p)))).flat();
  const amounts = new Map<string, number>();
  const decimals = new Map<string, number>();
  for (const a of all) {
    const { mint, tokenAmount: t } = a.account.data.parsed.info;
    if (t.uiAmount && t.decimals > 0) {
      amounts.set(mint, (amounts.get(mint) ?? 0) + t.uiAmount);
      decimals.set(mint, t.decimals);
    }
  }
  const mints = [...amounts.keys()];
  const price = await prices(mints.slice(0, MAX_PRICED));
  const value = (m: string) => (price.has(m) ? price.get(m)! * amounts.get(m)! : null);
  const top = mints.filter((m) => price.has(m)).sort((a, b) => value(b)! - value(a)!).slice(0, MAX_CHECKED);
  const [tokens, cash] = await Promise.all([check(top), sellAll(top)]);
  // Four at a time: the public quote service allows about 90 a minute.
  async function sellAll(list: string[]) {
    const out = new Map<string, number>();
    const queue = [...list];
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let m = queue.shift(); m; m = queue.shift()) {
        const q = await fairQuote(m, amounts.get(m)!, decimals.get(m)!, value(m)!);
        if (q !== null) out.set(m, q === "no-route" ? 0 : q);
      }
    }));
    return out;
  }
  return {
    total: mints.length,
    holdings: tokens.map((token) => ({ token, amount: amounts.get(token.address)!, value: value(token.address), cash: cash.get(token.address) ?? null })),
  };
}
