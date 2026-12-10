// Turn the raw measurements in data/ into the numbers shown on /proof.
// node scripts/summarise.mjs
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const file = readdirSync("data").filter((f) => /^evidence-.*\.jsonl$/.test(f)).sort().pop();
const rows = readFileSync(`data/${file}`, "utf8").trim().split("\n").map((l) => JSON.parse(l));

// Sales over a quarter of the whole supply, and failed requests, aren't evidence either way: left out and counted.
const BANDS = ["minutes old", "under $1k", "$1k to $10k", "$10k to $100k", "over $100k"];
const SELLABLE = ["ok", "NO_ROUTES_FOUND", "TOKEN_NOT_TRADABLE"];
const usable = rows.filter((r) => SELLABLE.includes(r.sales?.[100].result));
const groups = Object.fromEntries([100, 1000].map((usd) => [usd, BANDS.map((name) => {
  const g = rows.filter((r) => r.band === name && SELLABLE.includes(r.sales[usd].result)).map((r) => r.sales[usd]);
  const n = (f) => g.filter(f).length;
  return {
    name, total: g.length,
    full: n((r) => r.cash >= usd * 0.9), part: n((r) => r.cash >= usd * 0.5 && r.cash < usd * 0.9), bad: n((r) => r.cash < usd * 0.5), none: n((r) => r.result !== "ok"),
  };
})]));

// Sales under $1 are rounding noise.
const sims = rows.filter((r) => r.sim?.executed != null && r.sim.quoted >= 1)
  .map((r) => ({ name: r.name, mint: r.mint, wallet: r.sim.wallet, slot: r.sim.slot, listed: r.sim.listed, quoted: r.sim.quoted, executed: r.sim.executed, off: Math.abs(r.sim.executed / r.sim.quoted - 1) }));
const worst = usable.filter((r) => r.sales[100].cash < 90).sort((a, b) => a.sales[100].cash - b.sales[100].cash).filter((r) => !/pedo|tits/i.test(r.name)).slice(0, 6)
  .map(({ name, mint, liquidity, sales, at }) => ({ name, mint, liquidity, cash: sales[100].cash, at }));

let verdicts = null;
if (existsSync("data/backtest.json")) {
  const all = JSON.parse(readFileSync("data/backtest.json", "utf8"));
  const seen = all.filter((r) => r.later?.price);
  verdicts = {
    total: all.length, missing: all.length - seen.length, from: all[0].at, to: all.at(-1).at,
    levels: ["red", "amber", "green"].map((level) => {
      const g = seen.filter((r) => r.level === level), ch = g.map((r) => r.later.price / r.price - 1).sort((a, b) => a - b);
      return {
        level, total: g.length, median: ch.length ? (ch[(ch.length - 1) >> 1] + ch[ch.length >> 1]) / 2 : null,
        halved: ch.filter((c) => c <= -0.5).length, up: ch.filter((c) => c > 0).length, doubled: ch.filter((c) => c >= 1).length,
        quiet: g.filter((r) => r.later.traders === 0).length,
      };
    }),
  };
}
let agreement = null;
if (existsSync("data/agreement.json")) {
  const all = JSON.parse(readFileSync("data/agreement.json", "utf8")).filter((r) => SELLABLE.includes(r.sale.result));
  agreement = { total: all.length, levels: ["green", "amber", "red"].map((level) => {
    const g = all.filter((r) => r.level === level).map((r) => r.sale), n = (f) => g.filter(f).length;
    return { name: level, total: g.length, full: n((r) => r.cash >= 90), part: n((r) => r.cash >= 50 && r.cash < 90), bad: n((r) => r.cash < 50), none: n((r) => r.result !== "ok") };
  }) };
  copyFileSync("data/agreement.json", "public/proof-agreement.json");
}
const out = { agreement, from: rows[0].at, to: rows.at(-1).at, sampled: rows.length, left: rows.length - usable.length, groups, sims: { total: sims.length, exact: sims.filter((s) => s.off <= 0.01).length, misses: sims.filter((s) => s.off > 0.01), list: sims.sort((a, b) => a.off - b.off) },
  failed: rows.filter((r) => r.sim?.simError).length, frozen: rows.reduce((t, r) => t + (r.sim?.frozen ?? 0), 0), worst, verdicts };
copyFileSync(`data/${file}`, "public/proof-sales.jsonl");
if (existsSync("data/backtest.json")) copyFileSync("data/backtest.json", "public/proof-verdicts.json");
writeFileSync("data/proof.json", JSON.stringify(out, null, 1));
console.log(JSON.stringify({ ...out, sims: { ...out.sims, list: undefined } }, null, 1));
