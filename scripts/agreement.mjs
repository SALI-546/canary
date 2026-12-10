// Did Canary's verdict, built from CoinGecko data alone, agree with the live sale quote?
// Needs the app running. node scripts/agreement.mjs [http://localhost:3210]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const BASE = process.argv[2] ?? "http://localhost:3210";
const file = readdirSync("data").filter((f) => /^evidence-.*\.jsonl$/.test(f)).sort().pop();
const rows = readFileSync(`data/${file}`, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => r.sales);
const out = [];
for (let i = 0; i < rows.length; i += 10) {
  const part = rows.slice(i, i + 10);
  const r = await fetch(`${BASE}/api/check?a=${part.map((x) => x.mint).join(",")}`);
  const list = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(list));
  for (const t of list) {
    const row = part.find((x) => x.mint === t.address);
    out.push({ mint: t.address, name: t.name, band: row.band, sale: row.sales[100], level: t.verdict.level, sentence: t.verdict.sentence });
  }
  await new Promise((s) => setTimeout(s, 1500));
}
writeFileSync("data/agreement.json", JSON.stringify(out, null, 1));
const t = {};
for (const x of out) { if (!["ok", "NO_ROUTES_FOUND", "TOKEN_NOT_TRADABLE"].includes(x.sale.result)) continue; const k = `${x.level} | ${x.sale.result !== "ok" ? "no buyer" : x.sale.cash >= 90 ? "paid 90+" : x.sale.cash >= 50 ? "50-90" : "under 50"}`; t[k] = (t[k] ?? 0) + 1; }
console.log(t);
console.log(out.filter((x) => x.level !== "red" && x.sale.result === "ok" && x.sale.cash < 50));
