import { test } from "node:test";
import assert from "node:assert/strict";
import { judge, type Signals } from "./verdict.ts";

const clean: Signals = {
  ageMin: 2000, liquidity: 115_000, onCurve: false, mint: "no", freeze: "no", honeypot: null,
  top10: 23, holders: 2815, clones: false, dev: 0.04, verified: true, listed: false, score: 83, nsfw: false,
  buys: 100, sells: 90, traders: 80, changeH1: 1, changeH24: 5,
};
const v = (o: Partial<Signals> = {}) => judge({ ...clean, ...o });

test("a clean token is green", () => assert.equal(v().level, "green"));
test("missing data is never green", () => {
  for (const k of ["mint", "freeze", "top10", "dev", "liquidity", "ageMin"] as const)
    assert.notEqual(v({ [k]: null }).level, "green", k);
});
test("honeypot is red", () => assert.equal(v({ honeypot: true }).level, "red"));
test("drained pool is red despite a good score", () => {
  const r = v({ liquidity: 0.006, dev: 82, top10: 89, verified: false, score: 62 });
  assert.equal(r.level, "red");
  assert.equal(r.sentence, "there's no money left in the pool, and the developer holds 82% of it.");
});
test("newborn with a few wallets and a crash is red", () => {
  const r = v({ ageMin: 2, liquidity: 466, onCurve: true, top10: null, holders: null, verified: false, score: 20, buys: 8, sells: 9, traders: 3, changeH1: -65, changeH24: -65 });
  assert.equal(r.level, "red");
});
test("unmeasured newborn is too early, not red", () => {
  const r = v({ ageMin: 2, liquidity: 0, onCurve: true, mint: null, freeze: null, top10: null, dev: null, verified: false, score: 1, buys: 1, sells: 0, traders: 1, changeH1: 0, changeH24: 0 });
  assert.equal(r.level, "amber");
  assert.equal(r.lead, "Too early to tell");
});
test("tokenized asset with issuer controls is amber", () => assert.equal(v({ mint: "yes", freeze: "yes", top10: 75, holders: 69_967, liquidity: 400_000 }).level, "amber"));
test("a verified tokenized stock with a modest pool is a catch, not a trap", () => {
  const stock = { mint: "yes", freeze: "yes", top10: 63, holders: 6847, liquidity: 105_000, dev: 0 } as const;
  assert.equal(v({ ...stock, listed: true }).lead, "Know the catch");
  assert.equal(v({ ...stock, listed: false }).level, "red"); // same controls, but nobody vouches for it
  assert.equal(v({ ...stock, listed: true, liquidity: 400 }).level, "red"); // official, but you still can't sell
});
test("impossible concentration is ignored and never green", () => {
  const r = v({ top10: 103.9 });
  assert.notEqual(r.level, "green");
  assert.ok(r.unknown.some((u) => u.includes("inconsistent")));
});
test("mint authority with little liquidity is red", () => assert.equal(v({ mint: "yes", liquidity: 3000 }).level, "red"));
test("USDC is never red", () => {
  const r = v({ mint: "yes", freeze: "yes", liquidity: null, ageMin: null, dev: null, top10: 40, holders: 9_658_730 });
  assert.equal(r.level, "amber");
});
test("implausible newborn liquidity is not good news", () => {
  const r = v({ ageMin: 2, liquidity: 12_200_000 });
  assert.equal(r.level, "amber");
  assert.ok(!r.good.some((g) => g.includes("pool")));
  assert.ok(r.unknown.some((u) => u.includes("not believable")));
});
test("a verified stablecoin with concentrated holders is not red", () => {
  assert.equal(v({ mint: "yes", freeze: "yes", top10: 99, holders: 60_000, liquidity: 9_900_000 }).level, "amber");
});
test("a token that can't be sold near its price is red, however good the rest looks", () => {
  const r = v({ exit: 0.0001 });
  assert.equal(r.level, "red");
  assert.equal(r.sentence, "$100 of it sells for less than $1.");
});
test("the sell test doesn't condemn a newborn", () => assert.notEqual(v({ exit: 0.4, ageMin: 5 }).level, "red"));
test("no buyer at all is red", () => assert.equal(v({ exit: 0 }).level, "red"));
test("a big verified token nobody will buy is never green", () => assert.equal(v({ exit: 0, holders: 200_000, liquidity: 50_000 }).level, "amber"));
test("a crowd of identical wallets is red, whatever its trust score", () => {
  const r = v({ clones: true, verified: false, score: 83, top10: 0.5, liquidity: 2_700_000 });
  assert.equal(r.level, "red");
  assert.equal(r.sentence, "its owners look fake: 30 top wallets hold the exact same amount, and CoinGecko hasn't verified it.");
  assert.equal(v({ clones: true }).level, "green"); // equal shares happen in official tokens, such as locked team wallets
});
test("a token nobody vouches for is never green", () => {
  const r = v({ verified: false, score: 83 });
  assert.equal(r.level, "amber");
  assert.equal(r.sentence, "nobody can create more or lock yours, but CoinGecko hasn't verified it.");
  assert.equal(v({ verified: false, listed: true, score: 83 }).level, "green");
});
test("being official doesn't excuse two serious problems", () => {
  assert.equal(v({ listed: true, liquidity: 12_000, dev: 45, changeH24: -70 }).level, "red");
});
test("a sale we couldn't price is never green", () => {
  const r = v({ exit: null });
  assert.equal(r.level, "amber");
  assert.equal(r.sentence, "nobody can create more or lock yours, but we couldn't test a sale just now.");
  assert.ok(r.unknown.some((u) => u.startsWith("Sell test")));
  assert.equal(v({ exit: 0.97 }).level, "green");
});
test("an official token isn't condemned for one quiet pool", () => {
  const big = { listed: true, top10: 77, holders: 400_000, liquidity: 900_000, buys: 6, sells: 6, traders: 2 } as const;
  assert.equal(v(big).lead, "Know the catch");
  assert.equal(v({ ...big, verified: false, listed: false, holders: 900 }).level, "red"); // same figures, nobody vouching
});
test("clean and its sentence agree about the top 10", () => {
  assert.equal(v({ top10: 44.4 }).level, "green");
  const r = v({ top10: 44.6 });
  assert.equal(r.level, "amber");
  assert.equal(r.sentence, "nobody can create more or lock yours, but the top 10 wallets hold 45%.");
});
test("a low trust score keeps even a verified token from green", () => assert.equal(v({ score: 29 }).level, "amber"));
test("less than a day of trading is never green", () => {
  assert.equal(v({ ageMin: 900 }).sentence, "nobody can create more or lock yours, but its main pool opened only 15 hours ago.");
  assert.equal(v({ ageMin: 900, verified: false }).sentence, "nobody can create more or lock yours, but it's only 15 hours old.");
});
test("whatever keeps a token from green is explained", () => {
  for (const o of [{ score: null }, { ageMin: null }, { changeH24: null }] as Partial<Signals>[]) {
    const r = v({ exit: 1, ...o });
    assert.equal(r.level, "amber");
    assert.ok(r.unknown.length > v({ exit: 1 }).unknown.length, JSON.stringify(o));
  }
  const listed = v({ exit: 1, verified: false, listed: true, score: 52 });
  assert.equal(listed.level, "amber");
  assert.equal(listed.sentence, "nobody can create more or lock yours, but CoinGecko hasn't verified it.");
});
test("a level always matches the rounded figure it prints", () => {
  assert.equal(v({ exit: 0.796 }).level, "green");
  assert.equal(v({ exit: 0.4996 }).level, "amber");
  assert.equal(v({ score: 39.6 }).level, "green");
  assert.equal(v({ dev: 9.6 }).sentence, "nobody can create more or lock yours, but the developer still holds 10%.");
});
test("a sale far above the listed price is not a pass", () => {
  const r = v({ exit: 3 });
  assert.equal(r.level, "amber");
  assert.ok(!r.good.some((g) => g.includes("listed price")));
});
test("money spread over several pools is described that way", () => {
  assert.equal(v({ allPools: true, listed: true }).sentence, "nobody can create more or lock yours, there's $115k across its pools, and ownership is spread out.");
});
