import "server-only";
import { sellQuote } from "./jupiter";
import { judge, type Signals, type YesNo } from "./verdict";
import { ADDRESS, TEST_SIZES, type Candle, type Detail, type ExitResult, type Market, type SearchReport, type Suggestion, type Token, type Trade, type View } from "./types";

const ROOT = "https://pro-api.coingecko.com/api/v3";
const GLOBAL = /^\/(search|pools\/megafilter)/;

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/* The API is loosely typed JSON; everything is normalised right here. */
/* eslint-disable @typescript-eslint/no-explicit-any */
async function load(path: string): Promise<any> {
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) throw new ApiError(500, "COINGECKO_API_KEY is not set");
  const url = /^\/(simple|coins|search\?)/.test(path) ? ROOT + path : `${ROOT}/onchain${GLOBAL.test(path) ? "" : "/networks/solana"}${path}`;
  const ask = () => fetch(url, { headers: { "x-cg-pro-api-key": key }, cache: "no-store", signal: AbortSignal.timeout(8000) });
  // One more try when the service hiccups (a timeout or a server error), never when it says no.
  let r = await ask().catch(() => null);
  if (!r || r.status === 408 || r.status >= 500) { await new Promise((f) => setTimeout(f, 400)); r = await ask(); }
  if (!r.ok) throw new ApiError(r.status, `CoinGecko returned ${r.status}`);
  return r.json();
}

// Next's fetch cache serves stale data first, which would show old tokens as "just born".
// This one never returns anything older than its limit, and shares in-flight requests.
const cache = new Map<string, { until: number; value: Promise<any> }>();
function get(path: string, seconds: number): Promise<any> {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && hit.until > now) return hit.value;
  if (cache.size > 500) for (const [k, v] of cache) if (v.until < now) cache.delete(k);
  if (cache.size > 1000) cache.clear();
  const value = load(path);
  cache.set(path, { until: now + seconds * 1000, value });
  value.catch(() => cache.delete(path));
  return value;
}

const num = (x: unknown): number | null => {
  if (x === null || x === undefined || x === "") return null;
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};
const yesNo = (x: unknown): YesNo => (x === "yes" || x === "no" ? x : null);
/** Wallets 11 to 20 and 21 to 40 are ten wallets, then twenty. If the twenty hold exactly twice as much, all thirty hold the same. */
const clones = (h: any): boolean => {
  const ten = num(h?.distribution_percentage?.["11_20"]), twenty = num(h?.distribution_percentage?.["21_40"]);
  return (num(h?.count) ?? 0) >= 100 && ten !== null && twenty !== null && ten >= 0.1 && Math.abs(twenty / ten - 2) < 0.01;
};
const tokenOf = (pool: any): string => pool.relationships.base_token.data.id.replace(/^solana_/, "");

const CURVES = new Set(["pump-fun", "meteora-dbc", "raydium-launchlab"]);

/** Dollars like USDC are what other tokens are priced in, so no pool counts as theirs. For the ones CoinGecko lists and
 *  has verified, use the total across all their pools. For anything else that total is easy to fake, so leave it unknown. */
const totals = (pool: any, info: any, base: any) => (!pool && info?.coingecko_coin_id && info?.gt_verified === true ? base : null);

function signals(pool: any, info: any, base: any): Signals {
  const a = pool?.attributes;
  const h1 = a?.transactions?.h1;
  const dex: string | undefined = pool?.relationships?.dex?.data?.id;
  const created = a?.pool_created_at ? Date.parse(a.pool_created_at) : NaN;
  return {
    ageMin: Number.isNaN(created) ? null : Math.max(0, (Date.now() - created) / 60_000),
    liquidity: num(a?.reserve_in_usd) ?? num(totals(pool, info, base)?.total_reserve_in_usd),
    onCurve: !!dex && CURVES.has(dex) && info?.launchpad_details?.completed !== true,
    mint: yesNo(info?.mint_authority),
    freeze: yesNo(info?.freeze_authority),
    honeypot: typeof info?.is_honeypot === "boolean" ? info.is_honeypot : null,
    top10: num(info?.holders?.distribution_percentage?.top_10),
    holders: num(info?.holders?.count),
    clones: clones(info?.holders),
    dev: num(info?.developer_holding_percentage),
    verified: info?.gt_verified === true,
    listed: !!info?.coingecko_coin_id,
    score: num(info?.gt_score),
    nsfw: info?.is_nsfw === true,
    buys: num(h1?.buys),
    sells: num(h1?.sells),
    traders: num(h1?.unique_traders),
    changeH1: num(a?.price_change_percentage?.h1),
    changeH24: num(a?.price_change_percentage?.h24),
  };
}

const ACTIVE = "/pools/megafilter?networks=solana&include=base_token,dex&tx_count_min=100&tx_count_duration=24h&sort=";
const LISTS: Record<View, string[]> = {
  new: [1, 4, 10].map((p) => `/new_pools?include=base_token,dex&page=${p}`),
  trending: [1, 2].map((p) => `/trending_pools?duration=1h&include=base_token,dex&page=${p}`),
  gainers: [1, 2].map((p) => `${ACTIVE}h24_price_change_percentage_desc&page=${p}`),
  busiest: [1, 2].map((p) => `${ACTIVE}h24_volume_usd_desc&page=${p}`),
};

// Anyone can name a token anything. These stay out of the lists we show unasked; searching still finds them.
const RUDE = /n[i1]gg|f[a4]g+ot|\bk[i1]kes?\b|\bspics?\b|\bchinks?\b|retard|\brap(e|ist)s?\b|hitler|\bnazi|\bjews?\b|\btrann(y|ies)\b|porn|\bcum\b|pussy|\bcocks?\b|\bdicks?\b|penis|whore|\bsluts?\b|\bfuck|\bshit/i;

/** Newborns are sampled from three ages (about 1, 4 and 9 minutes) so the feed shows how they evolve.
 *  12 per page keeps us near 40 API calls a minute while someone is watching. */
export async function feed(mode: View): Promise<Token[]> {
  const pages = await Promise.all(LISTS[mode].map((p) => get(p, mode === "new" ? 40 : 90)));
  const pools = new Map<string, any>();
  const extra = new Map<string, any>();
  for (const page of pages) {
    for (const i of page.included ?? []) extra.set(i.id, i.attributes);
    for (const p of mode === "new" ? page.data.slice(0, 12) : page.data) if (!pools.has(tokenOf(p))) pools.set(tokenOf(p), p);
  }
  const addresses = [...pools.keys()];
  const infos = await Promise.all(addresses.map((a) => get(`/tokens/${a}/info`, 120).catch(() => null)));

  return addresses.map((address, i) =>
    build(address, pools.get(address), infos[i]?.data?.attributes, extra.get(`solana_${address}`), extra))
    .filter((t) => !t.signals.nsfw && !RUDE.test(`${t.name} ${t.symbol}`));
}

/** Some names arrive with HTML entities in them, others with invisible characters that flip the text to imitate another token. */
const plain = (s: string) => s.replace(/[\u0000-\u001f\u007f\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/&(amp|quot|#0?39|lt|gt);/g, (_, k) => ({ amp: "&", quot: '"', lt: "<", gt: ">" })[k as string] ?? "'");

function build(address: string, pool: any, info: any, base: any, dexes?: Map<string, any>): Token {
  const s = signals(pool, info, base);
  const a = pool?.attributes;
  const dexId: string | undefined = pool?.relationships?.dex?.data?.id;
  return {
    address,
    name: plain(info?.name ?? base?.name ?? "") || "Unnamed",
    symbol: plain(info?.symbol ?? base?.symbol ?? "") || "?",
    image: httpsOnly(info?.image?.small ?? info?.image_url ?? base?.image_url),
    createdAt: a?.pool_created_at ?? null,
    dex: (dexId && dexes?.get(dexId)?.name) ?? dexId ?? null,
    pool: a?.address ?? null,
    price: num(a?.base_token_price_usd) ?? num(base?.price_usd),
    volume24: num(a?.volume_usd?.h24) ?? num(totals(pool, info, base)?.volume_usd?.h24),
    spark: spark(a?.price_change_percentage, s.ageMin),
    signals: s,
    verdict: judge(s),
  };
}

// CoinGecko gives the change over several windows; inverting them gives past prices (now = 1).
function spark(change: any, ageMin: number | null): number[] {
  const windows: [string, number][] = [["h24", 1440], ["h6", 360], ["h1", 60], ["m30", 30], ["m15", 15], ["m5", 5]];
  if (ageMin !== null && ageMin < 5) ageMin = 5; // the 5-minute figure then means "since launch"
  const past = windows.filter(([, m]) => ageMin === null || m <= ageMin).map(([k]) => num(change?.[k]));
  const pts = past.filter((c): c is number => c !== null && c > -100).map((c) => 1 / (1 + c / 100));
  return pts.length ? [...pts, 1] : [];
}

export async function tokenBasics(address: string): Promise<{ price: number | null; decimals: number | null }> {
  const t = (await get(`/tokens/${address}`, 15)).data.attributes;
  return { price: num(t.price_usd), decimals: num(t.decimals) };
}

/** Public addresses of the latest buyers, newest first. */
export async function recentTraders(address: string): Promise<string[]> {
  const pools = ((await get(`/tokens/${address}/pools?page=1`, 15)).data ?? []).filter((p: any) => tokenOf(p) === address).slice(0, 2);
  const trades = (await Promise.all(pools.map(async (p: any) => (await get(`/pools/${p.attributes.address}/trades`, 15).catch(() => ({}))).data ?? []))).flat();
  // Buyers first, they are likelier to still hold some.
  const by = (kind: string) => trades.filter((t: any) => t.attributes.kind === kind).map((t: any) => t.attributes.tx_from_address);
  return [...new Set<string>([...by("buy"), ...by("sell")])];
}

/** Live sell test: compare a token's listed price with what a sale would really pay. */
export async function exitTest(address: string, usd: number): Promise<ExitResult> {
  const t = (await get(`/tokens/${address}`, 15)).data.attributes;
  const p = num(t.price_usd), supply = num(t.normalized_total_supply), dec = num(t.decimals);
  if (!p || dec === null) return { usd, cash: null, status: "unavailable" };
  const tokens = usd / p;
  if (supply && tokens > supply / 4) return { usd, cash: null, status: "too-big" };
  const q = await sellQuote(address, tokens, dec);
  return typeof q === "number" ? { usd, cash: q, status: "ok" } : { usd, cash: null, status: q ?? "unavailable" };
}

const httpsOnly = (u: unknown) => (typeof u === "string" && u.startsWith("https://") ? u : null);

/** Full verdicts for a handful of known addresses (search, watchlist, wallet). Keeps the given order. */
export async function check(addresses: string[]): Promise<Token[]> {
  if (!addresses.length) return [];
  const [multi, infos] = await Promise.all([
    get(`/tokens/multi/${addresses.join(",")}?include=top_pools`, 60),
    Promise.all(addresses.map((a) => get(`/tokens/${a}/info`, 120).catch(() => null))),
  ]);
  const base = new Map<string, any>((multi.data ?? []).map((t: any) => [t.attributes.address, t.attributes]));
  return addresses.flatMap((a, i) => {
    if (!base.has(a) && !infos[i]) return [];
    const pool = (multi.included ?? []).find((p: any) => p.type === "pool" && tokenOf(p) === a) ?? null;
    return [build(a, pool, infos[i]?.data?.attributes, base.get(a))];
  });
}

const lookup = (query: string) => get(`/search/pools?query=${encodeURIComponent(query.toLowerCase())}&network=solana&include=base_token`, 120);

/** Tokens whose own name or symbol uses every word typed. The API also matches the other side of a pair. */
function uses(query: string, included: any[] | undefined): Set<string> {
  const words = query.toLowerCase().split(/[\s$]+/).filter(Boolean);
  return new Set((included ?? []).filter((i) => { const t = `${i.attributes.name} ${i.attributes.symbol}`.toLowerCase(); return words.every((w) => t.includes(w)); }).map((i) => i.id.replace(/^solana_/, "")));
}

/** The coin CoinGecko lists under exactly this name or symbol, biggest first, and its address if it lives on Solana. */
async function listed(query: string): Promise<{ name: string; address: string | null } | null> {
  const q = query.toLowerCase().replace(/^\$/, "");
  const coins: any[] = (await get(`/search?query=${encodeURIComponent(q)}`, 3600)).coins ?? [];
  const coin = coins.find((c) => [c.symbol, c.name].some((x) => String(x).toLowerCase() === q));
  if (!coin) return null;
  const c = await get(`/coins/${encodeURIComponent(coin.id)}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`, 3600);
  const a = c.platforms?.solana;
  return { name: coin.name, address: typeof a === "string" && ADDRESS.test(a) ? a : null };
}

/** Everything using a name, with the original set apart from the rest. */
export async function search(query: string): Promise<SearchReport> {
  const [r, real] = await Promise.all([lookup(query), listed(query).catch(() => null)]);
  const named = uses(query, r.included);
  const found = [...new Set<string>((r.data ?? []).map(tokenOf))].filter((a) => a !== real?.address && named.has(a)).slice(0, 10);
  const tokens = await check(real?.address ? [real.address, ...found] : found);
  return {
    original: tokens.find((t) => t.address === real?.address) ?? null,
    elsewhere: real && !real.address ? real.name : null,
    others: tokens.filter((t) => t.address !== real?.address),
  };
}

/** Names only, for the search box: one request, however many results. */
export async function suggest(query: string): Promise<Suggestion[]> {
  const [r, real] = await Promise.all([lookup(query), listed(query).catch(() => null)]);
  const names = new Map<string, any>((r.included ?? []).map((i: any) => [i.id, i.attributes]));
  const named = uses(query, r.included);
  const out = new Map<string, Suggestion>();
  for (const p of r.data ?? []) {
    const address = tokenOf(p), t = names.get(`solana_${address}`);
    if (t && named.has(address) && !out.has(address)) out.set(address, { address, name: plain(t.name), symbol: plain(t.symbol), image: httpsOnly(t.image_url), pool: num(p.attributes.reserve_in_usd) });
  }
  const list = [...out.values()];
  if (!real?.address) return list.slice(0, 6);
  const top = out.get(real.address) ?? { address: real.address, name: real.name, symbol: query.toUpperCase(), image: null, pool: null };
  return [{ ...top, original: true }, ...list.filter((s) => s.address !== real.address)].slice(0, 6);
}

export async function market(): Promise<Market> {
  const r = await get("/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true", 60);
  return { sol: num(r.solana?.usd), change: num(r.solana?.usd_24h_change) };
}

/** The same sell test at several sizes: the more you sell into a small pool, the less each token pays. */
export const ladder = (address: string): Promise<ExitResult[]> => Promise.all(TEST_SIZES.map((usd) => exitTest(address, usd)));

/** USD prices for many tokens, used to rank a wallet's holdings. */
export async function prices(addresses: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const chunks: string[][] = [];
  for (let i = 0; i < addresses.length; i += 30) chunks.push(addresses.slice(i, i + 30));
  const res = await Promise.all(chunks.map((c) => get(`/tokens/multi/${c.join(",")}`, 60).catch(() => null)));
  for (const r of res) for (const t of r?.data ?? []) {
    const p = num(t.attributes.price_usd);
    if (p !== null) out.set(t.attributes.address, p);
  }
  return out;
}

export const FRAMES: Record<string, string> = {
  "1m": "minute?aggregate=1&limit=300",
  "5m": "minute?aggregate=5&limit=300",
  "15m": "minute?aggregate=15&limit=300",
  "1h": "hour?aggregate=1&limit=300",
  "4h": "hour?aggregate=4&limit=300",
  "1d": "day?aggregate=1&limit=300",
};

export async function candles(pool: string, frame: string): Promise<Candle[]> {
  const r = await get(`/pools/${pool}/ohlcv/${FRAMES[frame]}`, 30);
  const rows: Candle[] = (r.data?.attributes?.ohlcv_list ?? []).filter((c: unknown[]) => c.every((n) => Number.isFinite(n)));
  return [...new Map(rows.map((c) => [c[0], c])).values()].sort((a, b) => a[0] - b[0]);
}

function links(info: any): Detail["links"] {
  const out: Detail["links"] = [];
  for (const site of info?.websites ?? []) if (/^https?:\/\//i.test(site)) { out.push({ label: "Website", href: site }); break; }
  if (/^\w{1,30}$/.test(info?.twitter_handle ?? "")) out.push({ label: "X", href: `https://x.com/${info.twitter_handle}` });
  if (/^\w{1,64}$/.test(info?.telegram_handle ?? "")) out.push({ label: "Telegram", href: `https://t.me/${info.telegram_handle}` });
  return out;
}

export async function detail(address: string): Promise<Detail> {
  const [infoRes, tokenRes, poolsRes] = await Promise.all([
    get(`/tokens/${address}/info`, 30),
    get(`/tokens/${address}`, 15),
    get(`/tokens/${address}/pools?page=1`, 15),
  ]);
  const info = infoRes.data.attributes;
  const token = tokenRes.data.attributes;
  // Only use a pool where this token is the base, otherwise price changes are inverted.
  const pool = (poolsRes.data ?? []).find((p: any) => tokenOf(p) === address) ?? null;
  const a = pool?.attributes;
  const poolAddress: string | null = a?.address ?? null;
  const [trades, test] = await Promise.all([
    poolAddress ? get(`/pools/${poolAddress}/trades`, 15).catch(() => null) : null,
    exitTest(address, 100).catch(() => null),
  ]);
  const built = build(address, pool, info, token);
  const s: Signals = { ...built.signals, exit: test?.status === "ok" ? test.cash! / 100 : test?.status === "no-route" && (built.signals.ageMin ?? 0) > 60 ? 0 : null };
  const dist = info.holders?.distribution_percentage;
  const windows = ["m5", "h1", "h6", "h24"] as const;
  const t24 = a?.transactions?.h24;

  return {
    ...built,
    signals: s,
    verdict: judge(s),
    image: httpsOnly(info.image?.large ?? info.image_url),
    price: num(token.price_usd) ?? num(a?.base_token_price_usd),
    fdv: num(token.fdv_usd),
    changes: windows.map((w) => num(a?.price_change_percentage?.[w])),
    day: t24 ? { buys: num(t24.buys) ?? 0, sells: num(t24.sells) ?? 0, buyers: num(t24.buyers) ?? 0, sellers: num(t24.sellers) ?? 0 } : null,
    split: dist ? [num(dist.top_10) ?? 0, num(dist["11_20"]) ?? 0, num(dist["21_40"]) ?? 0, num(dist.rest) ?? 0] : null,
    links: links(info),
    graduation: num(info.launchpad_details?.graduation_percentage),
    graduated: info.launchpad_details?.completed === true,
    trades: poolAddress && !trades ? null : (trades?.data ?? []).slice(0, 25).map((t: any): Trade => ({
      id: t.id, kind: t.attributes.kind, usd: num(t.attributes.volume_in_usd) ?? 0,
      at: t.attributes.block_timestamp, tx: t.attributes.tx_hash, wallet: t.attributes.tx_from_address,
    })),
  };
}
