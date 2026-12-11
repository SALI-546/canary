// Were the verdicts right? Snapshot newborn tokens with their verdict, wait, then look again.
// node --env-file=.env --experimental-strip-types scripts/backtest.ts [minutes]
import { writeFileSync } from "node:fs";
import { judge } from "../lib/verdict.ts";

const WAIT = Number(process.argv[2] ?? 60);
const base = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana";
const headers = { "x-cg-pro-api-key": process.env.COINGECKO_API_KEY!.trim() };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/* eslint-disable @typescript-eslint/no-explicit-any */
async function get(path: string): Promise<any> {
  await sleep(150);
  try { const r = await fetch(base + path, { headers, signal: AbortSignal.timeout(15_000) }); return r.ok ? await r.json() : null; } catch { return null; }
}
const n = (x: any) => (x === null || x === undefined ? null : Number(x));
const yn = (x: any) => (x === "yes" || x === "no" ? x : null);

const rows = new Map<string, any>();
for (let round = 0; round < 4; round++) {
  if (round) await sleep(150_000);
  for (const page of [4, 10]) for (const p of (await get(`/new_pools?page=${page}`))?.data ?? []) {
    const mint = p.relationships.base_token.data.id.slice(7);
    if (rows.has(mint)) continue;
    const i = (await get(`/tokens/${mint}/info`))?.data?.attributes;
    const a = p.attributes, h1 = a.transactions.h1, dex = p.relationships.dex.data.id;
    if (!i || !n(a.base_token_price_usd)) continue;
    const ageMin = (Date.now() - Date.parse(a.pool_created_at)) / 60_000;
    const v = judge({
      ageMin, liquidity: n(a.reserve_in_usd), onCurve: ["pump-fun", "meteora-dbc", "raydium-launchlab"].includes(dex) && i.launchpad_details?.completed !== true,
      mint: yn(i.mint_authority), freeze: yn(i.freeze_authority), honeypot: typeof i.is_honeypot === "boolean" ? i.is_honeypot : null,
      top10: n(i.holders?.distribution_percentage?.top_10), holders: n(i.holders?.count), clones: false, dev: n(i.developer_holding_percentage),
      verified: i.gt_verified === true, listed: !!i.coingecko_coin_id, score: n(i.gt_score), nsfw: i.is_nsfw === true, buys: h1.buys, sells: h1.sells, traders: h1.unique_traders,
      changeH1: n(a.price_change_percentage.h1), changeH24: n(a.price_change_percentage.h24),
    });
    rows.set(mint, { mint, name: i.name, pool: a.address, at: new Date().toISOString(), ageMin, level: v.level, lead: v.lead, sentence: v.sentence, price: n(a.base_token_price_usd), liquidity: n(a.reserve_in_usd) });
  }
  console.log("round", round, rows.size);
}
await sleep(WAIT * 60_000);
for (const r of rows.values()) {
  const p = (await get(`/pools/${r.pool}`))?.data?.attributes;
  r.later = p ? { at: new Date().toISOString(), price: n(p.base_token_price_usd), liquidity: n(p.reserve_in_usd), traders: p.transactions?.m30?.unique_traders ?? null } : null;
}
const all = [...rows.values()];
writeFileSync(new URL("../data/backtest.json", import.meta.url), JSON.stringify(all, null, 1));
for (const g of ["red", "amber", "green"]) {
  const x = all.filter((r) => r.level === g && r.later?.price);
  const ch = x.map((r) => r.later.price / r.price - 1).sort((a, b) => a - b);
  console.log(g, "n", x.length, "median change", ch.length ? (ch[ch.length >> 1] * 100).toFixed(0) + "%" : "-",
    "down 50%+", ch.filter((c) => c <= -0.5).length, "down 80%+", ch.filter((c) => c <= -0.8).length, "up", ch.filter((c) => c > 0).length, "doubled", ch.filter((c) => c >= 1).length,
    "no trader in last 30m", x.filter((r) => r.later.traders === 0).length);
}
