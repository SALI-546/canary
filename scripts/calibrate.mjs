// Wider Phase 0 sample: node --env-file=.env scripts/calibrate.mjs
import { writeFileSync } from "node:fs";
const key = process.env.COINGECKO_API_KEY?.trim();
if (!key) throw new Error("COINGECKO_API_KEY is empty");
const base = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana";
async function get(path) {
  const r = await fetch(base + path, { headers: { "x-cg-pro-api-key": key } });
  if (!r.ok) throw new Error(`${r.status} ${path} ${(await r.text()).slice(0, 150)}`);
  return r.json();
}
const groups = { new_p1: "/new_pools?page=1", new_p5: "/new_pools?page=5", new_p10: "/new_pools?page=10",
  trending: "/trending_pools?duration=1h", top: "/pools?page=1" };
const seen = new Set(), rows = [];
for (const [group, path] of Object.entries(groups)) {
  let pools; try { pools = (await get(path)).data; } catch (e) { console.log(group, e.message); continue; }
  for (const p of pools) {
    const mint = p.relationships.base_token.data.id.replace("solana_", "");
    if (seen.has(mint)) continue; seen.add(mint);
    try {
      const a = (await get(`/tokens/${mint}/info`)).data.attributes, t = p.attributes;
      rows.push({ group, mint, name: a.name, dex: p.relationships.dex.data.id,
        ageMin: Math.round((Date.now() - Date.parse(t.pool_created_at)) / 6e4), liq: Number(t.reserve_in_usd),
        h1: t.transactions.h1, chg: Number(t.price_change_percentage.h1), honeypot: a.is_honeypot,
        mintAuth: a.mint_authority, freeze: a.freeze_authority, top10: a.holders?.distribution_percentage?.top_10,
        holders: a.holders?.count, dev: a.developer_holding_percentage, score: a.gt_score, verified: a.gt_verified,
        grad: a.launchpad_details?.graduation_percentage, completed: a.launchpad_details?.completed });
    } catch (e) { console.log(group, mint, e.message); }
    await new Promise((r) => setTimeout(r, 150));
  }
}
writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
const tally = (k, xs) => xs.reduce((o, r) => ((o[String(r[k])] = (o[String(r[k])] || 0) + 1), o), {});
const q = (xs) => { xs = xs.filter(Number.isFinite).sort((a, b) => a - b); return xs.length ? [0, .25, .5, .75, 1].map((f) => +xs[Math.floor(f * (xs.length - 1))].toFixed(1)).join(" / ") : "none"; };
for (const g of Object.keys(groups)) {
  const xs = rows.filter((r) => r.group === g);
  console.log(`\n## ${g} n=${xs.length} (min/q1/median/q3/max)`);
  for (const k of ["honeypot", "mintAuth", "freeze", "verified", "completed", "dex"]) console.log(k, JSON.stringify(tally(k, xs)));
  console.log("holders present", xs.filter((r) => r.top10 != null).length);
  for (const k of ["ageMin", "liq", "score", "chg"]) console.log(k, q(xs.map((r) => r[k] ?? NaN)));
  for (const k of ["top10", "dev", "grad"]) console.log(k, q(xs.map((r) => r[k] == null ? NaN : Number(r[k]))));
  console.log("traders h1", q(xs.map((r) => r.h1?.unique_traders ?? r.h1?.buyers)));
}
console.log("\nNOTABLE", rows.filter((r) => r.honeypot !== "unknown" || r.mintAuth !== "no" || r.freeze !== "no" || Number(r.top10) > 60 || Number(r.dev) > 10).map((r) => JSON.stringify(r)).join("\n"));
