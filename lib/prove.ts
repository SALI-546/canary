import "server-only";
import { address, getAddressEncoder, getProgramDerivedAddress, type Address } from "@solana/addresses";
import { recentTraders, tokenBasics } from "./coingecko";
import { swapTransaction } from "./jupiter";
import { rpc } from "./rpc";
import { USDC, type Proof } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
const usdcOf = (list: any[] | undefined, owner: string) =>
  (list ?? []).filter((b) => b.mint === USDC && b.owner === owner).reduce((t, b) => t + Number(b.uiTokenAmount.uiAmountString ?? 0), 0);

const ATA = address("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"].map((p) => address(p));
const enc = getAddressEncoder();

/** The standard account where a wallet keeps a given token. Worked out locally, so no request is needed. */
async function tokenAccount(owner: string, mint: string, program: Address): Promise<Address> {
  const [key] = await getProgramDerivedAddress({ programAddress: ATA, seeds: [enc.encode(address(owner)), enc.encode(program), enc.encode(address(mint))] });
  return key;
}

/** Recent traders who still hold the token, checked 50 wallets per request until one owns enough for the whole test. */
async function holders(mint: string, wanted: bigint): Promise<{ owner: string; amount: bigint }[]> {
  const wallets = (await recentTraders(mint)).slice(0, 150);
  const out: { owner: string; amount: bigint }[] = [];
  for (let at = 0; at < wallets.length && !out.some((h) => h.amount >= wanted); at += 50) {
    const keys = await Promise.all(wallets.slice(at, at + 50).flatMap((w) => PROGRAMS.map((p) => tokenAccount(w, mint, p))));
    const r = await rpc("getMultipleAccounts", [keys, { encoding: "jsonParsed" }]);
    for (const a of r.value) {
      const i = a?.data?.parsed?.info;
      if (i?.state !== "frozen" && BigInt(i?.tokenAmount?.amount ?? 0) > BigInt(0)) out.push({ owner: i.owner, amount: BigInt(i.tokenAmount.amount) });
    }
  }
  // Biggest first: they can cover the amount being tested.
  return out.sort((x, y) => (y.amount > x.amount ? 1 : -1)).slice(0, 4);
}

async function run(mint: string, usd: number): Promise<Proof> {
  const { price, decimals } = await tokenBasics(mint);
  if (!price || decimals === null) return { status: "no-wallet" };
  const wanted = BigInt(Math.floor((usd / price) * 10 ** decimals));
  let last: Proof = { status: "no-wallet" };
  for (const c of await holders(mint, wanted)) {
    const amount = c.amount < wanted ? c.amount : wanted;
    const built = await swapTransaction(mint, amount, c.owner).catch(() => null);
    if (!built || built === "no-route") { last = { status: built ?? "unavailable" }; continue; }
    // sigVerify off: validators run the sale against live state, but it can never be submitted.
    const r = await rpc("simulateTransaction", [built.transaction, { encoding: "base64", sigVerify: false, replaceRecentBlockhash: true, commitment: "processed" }]).catch(() => null);
    if (!r?.value || r.value.err) { last = { status: "inconclusive" }; continue; }
    return {
      status: "ok", wallet: c.owner, slot: r.context.slot,
      listed: (Number(amount) / 10 ** decimals) * price,
      quoted: built.out,
      executed: usdcOf(r.value.postTokenBalances, c.owner) - usdcOf(r.value.preTokenBalances, c.owner),
    };
  }
  return last;
}

const cache = new Map<string, { until: number; value: Promise<Proof> }>();

/** Run a real sale through Solana in simulation, from a wallet that owns the token. Nothing is signed or sent. */
export function prove(mint: string, usd: number): Promise<Proof> {
  const key = `${mint}:${usd}`, now = Date.now(), hit = cache.get(key);
  if (hit && hit.until > now) return hit.value;
  if (cache.size > 200) cache.clear();
  const value = run(mint, usd);
  cache.set(key, { until: now + 60_000, value });
  value.then((p) => { if (p.status !== "ok") cache.delete(key); }, () => cache.delete(key));
  return value;
}
