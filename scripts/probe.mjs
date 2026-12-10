// Phase 0: check that CoinGecko returns the fields the verdict needs.
// With key:    node --env-file=.env scripts/probe.mjs
// Without key: node scripts/probe.mjs  (public GeckoTerminal API, slow rate limit)
const key = process.env.COINGECKO_API_KEY?.trim();
const base = key
  ? "https://pro-api.coingecko.com/api/v3/onchain"
  : "https://api.geckoterminal.com/api/v2";
const headers = key ? { "x-cg-pro-api-key": key } : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path) {
  const r = await fetch(`${base}/networks/solana${path}`, { headers });
  if (!r.ok) throw new Error(`${r.status} ${path} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
const mintOf = (p) => p.relationships.base_token.data.id.replace("solana_", "");

console.log("source:", key ? "pro API" : "public API");
const fresh = await get("/new_pools");
const hot = await get("/trending_pools");
console.log("SAMPLE POOL", JSON.stringify(fresh.data[0], null, 1));
const picks = [
  ...fresh.data.slice(0, 5).map((p) => ["new", p]),
  ...hot.data.slice(0, 3).map((p) => ["hot", p]),
];
let shown = false;
for (const [kind, p] of picks) {
  await sleep(key ? 300 : 7000);
  try {
    const a = (await get(`/tokens/${mintOf(p)}/info`)).data.attributes;
    if (!shown) {
      console.log("SAMPLE INFO", JSON.stringify({ ...a, description: undefined }, null, 1));
      shown = true;
    }
    console.log(JSON.stringify({
      kind, name: a.name, ageMin: Math.round((Date.now() - Date.parse(p.attributes.pool_created_at)) / 6e4),
      liq: p.attributes.reserve_in_usd, honeypot: a.is_honeypot, mint: a.mint_authority,
      freeze: a.freeze_authority, top10: a.holders?.distribution_percentage?.top_10,
      holders: a.holders?.count, dev: a.developer_holding_percentage, score: a.gt_score,
      verified: a.gt_verified, launchpad: a.launchpad_details,
    }));
  } catch (e) { console.log(kind, "ERROR", e.message); }
}
