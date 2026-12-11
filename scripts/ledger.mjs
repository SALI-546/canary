// Verdicts recorded on Solana before anyone knows how they turn out.
//
//   snapshot  save the bird for ~100 tokens, then write the file's SHA-256 in a Solana memo
//   check     1h, 6h and 24h later, ask what the same tokens really sell for
//   watch     do both until the deadline: a snapshot every 12 hours, checks when due
//
// node --env-file=.env scripts/ledger.mjs <snapshot|check|watch>   (the app must be running)
// The recording key lives outside the repository.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";

const DIR = "data/ledger", APP = process.env.CANARY_URL || "http://localhost:3210";
const WALLET = `${homedir()}/.config/canary/recorder.json`;
const CG = "https://pro-api.coingecko.com/api/v3/onchain", KEY = process.env.COINGECKO_API_KEY.trim();
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const SKIP = new Set([USDC, "So11111111111111111111111111111111111111112", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"]);
const RULES = Number(/RULES = (\d+)/.exec(readFileSync("lib/verdict.ts", "utf8"))[1]); // which version of the verdict made these
const HOURS = [1, 6, 24], EVERY = 12, STOP = Date.parse("2026-12-15T20:00:00Z"), HOUR = 3_600_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const log = (...a) => console.log(new Date().toISOString(), ...a);

async function json(url, headers = {}) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
      if (r.status !== 429 && r.status < 500) return { status: r.status, body: await r.json() };
    } catch { /* try again */ }
    await sleep(5000 * (i + 1));
  }
  return { status: 0, body: {} };
}
const cg = async (p) => (await json(CG + p, { "x-cg-pro-api-key": KEY })).body;

// Fixed in advance: the busiest pools at least a day old in four sizes, plus tokens minutes old.
const old = (min, max) => `/pools/megafilter?networks=solana&pool_created_hour_min=24&sort=h24_tx_count_desc` + (min ? `&reserve_in_usd_min=${min}` : "") + (max ? `&reserve_in_usd_max=${max}` : "");
const PATHS = ["/networks/solana/new_pools?page=6", ...[[0, 1000], [1000, 10_000], [10_000, 100_000], [100_000, 0]].flatMap(([a, b]) => [old(a, b) + "&page=1", old(a, b) + "&page=2"])];
const CLAIM = "Verdicts use CoinGecko's data, plus a live Jupiter sale quote for any token about to be called green. Later we ask Jupiter again what each token's $100 worth (at the price saved here) sells for. We expect singing birds (green) to still be sellable, and tokens that pay under half their listed price to be mostly fallen birds (red). Every token is reported, including misses.";

async function snapshot() {
  const mints = new Set();
  for (const p of PATHS) for (const x of (await cg(p)).data ?? []) {
    const m = x.relationships.base_token.data.id.replace("solana_", "");
    if (!SKIP.has(m)) mints.add(m);
  }
  const list = [...mints].slice(0, 120), tokens = [];
  for (let i = 0; i < list.length; i += 10) {
    const part = list.slice(i, i + 10);
    const { status, body } = await json(`${APP}/api/check?a=${part.join(",")}`);
    if (status !== 200) throw new Error(`app answered ${status}`);
    const dec = Object.fromEntries(((await cg(`/networks/solana/tokens/multi/${part.join(",")}`)).data ?? []).map((t) => [t.attributes.address, t.attributes.decimals]));
    for (const t of body) if (t.price && dec[t.address] != null)
      tokens.push({ mint: t.address, name: t.name, bird: t.verdict.level, reason: t.verdict.sentence, price: t.price, decimals: dec[t.address], pool: t.signals.liquidity, ageMin: t.signals.ageMin === null ? null : Math.round(t.signals.ageMin) });
    await sleep(4000);
  }
  if (tokens.length < 50) throw new Error(`only ${tokens.length} tokens, not recording`);
  const at = new Date().toISOString(), id = at.slice(0, 16).replace(/:/g, ""), file = `${DIR}/${id}.json`;
  writeFileSync(file, JSON.stringify({ at, rules: RULES, claim: CLAIM, tokens }, null, 1), { flag: "wx" });
  await record(id);
}

/** Put the file's fingerprint on chain. Safe to run again if it failed halfway. */
async function record(id) {
  const file = `${DIR}/${id}.json`, hash = sha(file), n = read(file).tokens.length;
  const me = execFileSync("solana-keygen", ["pubkey", WALLET], { encoding: "utf8" }).trim();
  const out = execFileSync("solana", ["transfer", me, "0", "--from", WALLET, "--fee-payer", WALLET, "--keypair", WALLET, "--url", "mainnet-beta", "--commitment", "confirmed", "--with-memo", `canary verdicts sha256 ${hash} tokens ${n}`, "--output", "json"], { encoding: "utf8", timeout: 120_000 });
  const signature = JSON.parse(out).signature;
  writeFileSync(`${DIR}/${id}.proof.json`, JSON.stringify({ file: `${id}.json`, sha256: hash, tokens: n, signature, recorder: me, recordedAt: new Date().toISOString() }, null, 1));
  log("recorded", id, n, "tokens", signature);
}

async function check() {
  for (const id of ids()) {
    // Only the latest one due: if this machine slept, the earlier ones are missed, not filled in afterwards.
    const snap = read(`${DIR}/${id}.json`), h = HOURS.findLast((x) => Date.now() >= Date.parse(snap.at) + x * HOUR);
    const file = `${DIR}/${id}.after${h}h.json`;
    if (!h || existsSync(file)) continue;
    const rows = [], now = {};
    for (let i = 0; i < snap.tokens.length; i += 30)
      for (const t of (await cg(`/networks/solana/tokens/multi/${snap.tokens.slice(i, i + 30).map((x) => x.mint).join(",")}`)).data ?? []) now[t.attributes.address] = Number(t.attributes.price_usd) || null;
    for (const t of snap.tokens) {
      const amount = BigInt(Math.floor((100 / t.price) * 10 ** t.decimals));
      const q = await json(`https://lite-api.jup.ag/swap/v1/quote?inputMint=${t.mint}&outputMint=${USDC}&amount=${amount}&slippageBps=100`);
      rows.push({ mint: t.mint, at: new Date().toISOString(), listed: now[t.mint] ? 100 * now[t.mint] / t.price : null,
        result: q.status === 200 && q.body.outAmount ? "ok" : q.body.errorCode ?? `http ${q.status}`, cash: q.body.outAmount ? Number(q.body.outAmount) / 1e6 : null });
      await sleep(900);
    }
    // A bad connection isn't evidence: try again next time.
    if (rows.filter((r) => r.result.startsWith("http")).length > rows.length / 10) { log("too many failures", id, h); continue; }
    writeFileSync(file, JSON.stringify({ hours: h, rows }, null, 1));
    log("checked", id, `${h}h`);
  }
}
const ids = () => readdirSync(DIR).filter((f) => /^\d{4}-\d\d-\d\dT\d{4}\.json$/.test(f)).map((f) => f.slice(0, -5)).sort();

const cmd = process.argv[2];
if (cmd === "snapshot") await snapshot();
else if (cmd === "check") await check();
else if (cmd === "watch") while (Date.now() < STOP) {
  try {
    for (const id of ids()) if (!existsSync(`${DIR}/${id}.proof.json`)) await record(id);
    await check();
    const last = ids().at(-1);
    if (!last || Date.now() - Date.parse(read(`${DIR}/${last}.json`).at) > EVERY * HOUR) await snapshot();
  } catch (e) { log("problem", String(e.message ?? e).slice(0, 200)); }
  await sleep(10 * 60_000);
}
else console.log("usage: ledger.mjs snapshot|check|watch");
