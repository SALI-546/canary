// Turns the raw ledger files into data/ledger.json for the site, and copies the raw files to public/ledger so anyone can check them.
//   node scripts/ledger-summary.mjs
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const DIR = "data/ledger", OUT = "public/ledger";
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
mkdirSync(OUT, { recursive: true });

const snapshots = readdirSync(DIR).filter((f) => f.endsWith(".proof.json")).sort().map((f) => {
  const id = f.replace(".proof.json", ""), proof = read(`${DIR}/${f}`), snap = read(`${DIR}/${id}.json`);
  const sha = createHash("sha256").update(readFileSync(`${DIR}/${id}.json`)).digest("hex");
  if (sha !== proof.sha256) throw new Error(`${id} no longer matches its fingerprint on Solana`);
  copyFileSync(`${DIR}/${id}.json`, `${OUT}/${id}.json`);
  const bird = new Map(snap.tokens.map((t) => [t.mint, t.bird]));
  const checks = [1, 6, 24].flatMap((hours) => {
    const file = `${DIR}/${id}.after${hours}h.json`;
    if (!existsSync(file)) return [];
    copyFileSync(file, `${OUT}/${id}.after${hours}h.json`);
    const levels = ["green", "amber", "red"].map((name) => {
      const n = { name, total: 0, full: 0, part: 0, bad: 0, none: 0, unknown: 0 };
      for (const r of read(file).rows) {
        if (bird.get(r.mint) !== name) continue;
        n.total++;
        // Cash received against what the same tokens are listed at when we came back.
        const kept = r.cash !== null && r.listed ? r.cash / r.listed : null;
        if (/ROUTE|TRADABLE/.test(r.result)) n.none++;
        else if (kept === null) n.unknown++;
        else if (kept >= 0.9) n.full++;
        else if (kept >= 0.5) n.part++;
        else n.bad++;
      }
      return n;
    });
    const after = Math.round((Date.parse(read(file).rows[0].at) - Date.parse(snap.at)) / 3_600_000); // what it really was
    return [{ hours, after, levels }];
  });
  return { id, at: snap.at, rules: snap.rules ?? 1, tokens: proof.tokens, sha256: sha, signature: proof.signature, checks };
});
writeFileSync("data/ledger.json", JSON.stringify({ verdicts: snapshots.reduce((t, s) => t + s.tokens, 0), snapshots }, null, 1) + "\n");
console.log(snapshots.map((s) => `${s.id}: ${s.tokens} tokens, ${s.checks.length} checks`).join("\n"));
