// Evidence: how far is the listed price from real cash, and do quotes match what Solana executes?
// For each sampled token: CoinGecko price -> live Jupiter quote for $100 -> simulate that sale on
// Solana mainnet from a real recent buyer's public address. Nothing is signed or sent.
// node --env-file=.env scripts/evidence.mjs
import { address, getAddressEncoder, getProgramDerivedAddress } from "@solana/addresses";
import { appendFileSync, mkdirSync } from "node:fs";

const KEY = process.env.COINGECKO_API_KEY.trim();
const CG = "https://pro-api.coingecko.com/api/v3/onchain";
const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const SIM_RPC = process.env.SOLANA_RPC_URL || "https://solana-rpc.publicnode.com";
const JUP = process.env.JUPITER_API_KEY ? "https://api.jup.ag/swap/v1" : "https://lite-api.jup.ag/swap/v1";
const JH = process.env.JUPITER_API_KEY ? { "x-api-key": process.env.JUPITER_API_KEY } : {};
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const SKIP = new Set([USDC, "So11111111111111111111111111111111111111112", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const num = (x) => (x == null ? null : Number(x));
mkdirSync("data", { recursive: true });
const OUT = `data/evidence-${new Date().toISOString().slice(0, 16).replace(/:/g, "")}.jsonl`;

async function json(url, init) {
  try { const r = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) }); return { status: r.status, body: await r.json() }; } catch (e) { return { status: 0, body: { error: String(e) } }; }
}
const cg = async (p) => (await json(CG + p, { headers: { "x-cg-pro-api-key": KEY } })).body;
async function jup(path, init = {}) {
  for (let i = 0; i < 3; i++) {
    await sleep(900);
    const r = await json(JUP + path, { ...init, headers: { ...JH, ...init.headers } });
    if (r.status !== 429) return r;
    await sleep(8000);
  }
  return { status: 429, body: {} };
}
async function rpc(method, params) {
  for (let i = 0; i < 3; i++) {
    await sleep(700);
    const r = await json(method === "simulateTransaction" ? SIM_RPC : RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
    if (r.status !== 429) return r.body;
    await sleep(5000);
  }
  return { error: { message: "rate limited" } };
}

const ATA = address("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"].map((p) => address(p));
const enc = getAddressEncoder();

// The sample, fixed before measuring: the most-traded Solana pools at least a day old, in four
// liquidity bands, plus pools created minutes ago. Every token drawn is kept in the output.
const old = (min, max) => [1, 2].map((p) => `/pools/megafilter?networks=solana&pool_created_hour_min=24&sort=h24_tx_count_desc&page=${p}` + (min ? `&reserve_in_usd_min=${min}` : "") + (max ? `&reserve_in_usd_max=${max}` : ""));
const PATHS = [
  ...["6", "9"].map((p) => ["newborn", `/networks/solana/new_pools?page=${p}`]),
  ...[[0, 1000], [1000, 10_000], [10_000, 100_000], [100_000, 0]].flatMap(([a, b]) => old(a, b).map((p) => ["older", p])),
];
const BAND = (l) => (l < 1000 ? "under $1k" : l < 10_000 ? "$1k to $10k" : l < 100_000 ? "$10k to $100k" : "over $100k");

async function simulate(mint, pool, price, dec) {
  const trades = (await cg(`/networks/solana/pools/${pool}/trades`)).data ?? [];
  const buyers = [...new Set(trades.filter((x) => x.attributes.kind === "buy").map((x) => x.attributes.tx_from_address))].slice(0, 50);
  const keys = [];
  for (const program of PROGRAMS) for (const w of buyers)
    keys.push((await getProgramDerivedAddress({ programAddress: ATA, seeds: [enc.encode(address(w)), enc.encode(program), enc.encode(address(mint))] }))[0]);
  const read = keys.length ? await rpc("getMultipleAccounts", [keys, { encoding: "jsonParsed" }]) : { result: { value: [] } };
  if (!read.result) return { simError: `could not read accounts: ${read.error?.message ?? "no answer"}` };
  const found = read.result.value;
  const accounts = found.map((a) => a?.data?.parsed?.info).filter(Boolean).map((i) => ({ w: i.owner, amount: i.tokenAmount.amount, state: i.state }))
    .sort((x, y) => (BigInt(y.amount) > BigInt(x.amount) ? 1 : -1));
  const frozen = accounts.filter((a) => a.state === "frozen").length;
  const out = { buyersSeen: accounts.length, frozen };
  for (const a of accounts.filter((x) => BigInt(x.amount) > 0n && x.state !== "frozen").slice(0, 3)) {
    const want = BigInt(Math.floor((100 / price) * 10 ** dec)), amt = BigInt(a.amount) < want ? BigInt(a.amount) : want;
    const q = (await jup(`/quote?inputMint=${mint}&outputMint=${USDC}&amount=${amt}&slippageBps=1000`)).body;
    if (!q.outAmount) { out.simQuote = q.errorCode ?? "error"; continue; }
    const s = (await jup("/swap", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ quoteResponse: q, userPublicKey: a.w, wrapAndUnwrapSol: true }) })).body;
    if (!s.swapTransaction) { out.simError = "no transaction"; continue; }
    const sim = (await rpc("simulateTransaction", [s.swapTransaction, { encoding: "base64", sigVerify: false, replaceRecentBlockhash: true, commitment: "processed" }])).result;
    const v = sim?.value;
    if (!v) { out.simError = "no result"; continue; }
    if (v.err) { out.simError = JSON.stringify(v.err); out.simLog = (v.logs ?? []).filter((l) => /rror|frozen|failed/i.test(l)).slice(-3); continue; }
    const usdc = (l) => (l ?? []).filter((b) => b.mint === USDC && b.owner === a.w).reduce((t, b) => t + Number(b.uiTokenAmount.uiAmountString ?? 0), 0);
    Object.assign(out, { listed: (Number(amt) / 10 ** dec) * price, quoted: Number(q.outAmount) / 1e6, executed: usdc(v.postTokenBalances) - usdc(v.preTokenBalances), slot: sim.context.slot, wallet: a.w, simError: undefined, simLog: undefined });
    break;
  }
  return out;
}

const seen = new Set(SKIP);
let n = 0;
for (const [kind, path] of PATHS) {
  const list = await cg(path);
  if (!list.data) { console.log("skip", path, JSON.stringify(list).slice(0, 150)); continue; }
  for (const p of list.data) {
    const mint = p.relationships.base_token.data.id.replace("solana_", "");
    if (seen.has(mint)) continue;
    seen.add(mint);
    // The token's own main pool decides its band, not the pool we happened to find it through.
    const res = await cg(`/networks/solana/tokens/${mint}?include=top_pools`);
    const t = res.data?.attributes, main = res.included?.[0]?.attributes ?? p.attributes;
    const price = num(t?.price_usd), dec = num(t?.decimals), supply = num(t?.normalized_total_supply), liquidity = num(main.reserve_in_usd);
    const row = { at: new Date().toISOString(), kind, mint, name: t?.name ?? p.attributes.name, price, liquidity, created: main.pool_created_at };
    if (!price || dec == null || liquidity == null) { appendFileSync(OUT, JSON.stringify({ ...row, skipped: "price or liquidity missing" }) + "\n"); continue; }
    row.band = kind === "newborn" ? "minutes old" : BAND(liquidity);
    row.sales = {};
    for (const usd of [100, 1000]) {
      const tokens = usd / price;
      if (supply && tokens > supply / 4) { row.sales[usd] = { result: "too-big" }; continue; }
      const q = await jup(`/quote?inputMint=${mint}&outputMint=${USDC}&amount=${BigInt(Math.floor(tokens * 10 ** dec))}&slippageBps=100`);
      row.sales[usd] = q.status === 200 && q.body.outAmount ? { result: "ok", cash: Number(q.body.outAmount) / 1e6 } : { result: q.status === 400 ? q.body.errorCode ?? "error" : `http ${q.status}` };
    }
    row.sim = await simulate(mint, main.address ?? p.attributes.address, price, dec).catch((e) => ({ simError: String(e) }));
    appendFileSync(OUT, JSON.stringify(row) + "\n");
    if (++n % 10 === 0) console.log(n, row.band);
  }
}
console.log("done", n, OUT);
