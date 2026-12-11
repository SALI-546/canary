import type { Metadata } from "next";
import Link from "next/link";
import ledger from "@/data/ledger.json";
import proof from "@/data/proof.json";
import { COINGECKO } from "@/components/Source";
import { cash } from "@/lib/format";

export const metadata: Metadata = {
  title: "Does Canary get it right?",
  description: "Real sale quotes and Solana simulations, with the misses and the raw data.",
};

type Split = { name: string; total: number; full: number; part: number; bad: number; none: number };
const PARTS = [["full", "$90 or more"], ["part", "$50 to $90"], ["bad", "under $50"], ["none", "no buyer found"]] as const;
const BIRDS = { green: "Singing", amber: "Shivering", red: "Hanging" } as const;
const day = (s: string) => new Date(s).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

function Bars({ rows, label, caption }: { rows: Split[]; label: (name: string) => string; caption: string }) {
  return (
    <div className="panel">
      <p className="keys" aria-hidden="true">{PARTS.map(([k, t]) => <span key={k}><i className={`p-${k}`} />{t}</span>)}</p>
      <div className="tablescroll"><table className="split">
        <caption className="sr">{caption}</caption>
        <thead><tr><th scope="col" /><th scope="col" className="sr">Chart</th>{PARTS.map(([k, t]) => <th key={k} scope="col">{t}</th>)}</tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.name}>
            <th scope="row">{label(r.name)}<small>{r.total} tokens</small></th>
            <td className="strip-cell" aria-hidden="true"><div>{PARTS.map(([k, t]) => r[k] > 0 && <i key={k} className={`p-${k}`} style={{ flexGrow: r[k] }} title={`${label(r.name)}: ${r[k]} of ${r.total} ${t}`} />)}</div></td>
            {PARTS.map(([k]) => <td key={k} className="num">{r[k]}</td>)}
          </tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}

export default function Page() {
  const a = proof.agreement, s = proof.sims, v = proof.verdicts;
  const green = a.levels[0], red = a.levels[2], quiet = v.levels.reduce((t, l) => t + l.quiet, 0), under = a.levels.reduce((t, l) => t + l.bad, 0);
  return (
    <article className="proof">
      <header>
        <h1>Does Canary get it right? We measured it.</h1>
        <p>On {day(proof.from)} we took {proof.sampled} Solana tokens, asked what $100 of each would really sell for, and compared that with the bird. Nothing here is an estimate, and the misses are below.</p>
      </header>

      <div className="claims">
        <div className="red"><div><b className="num">{red.bad} of {under}</b><p>tokens that paid less than half their listed price all had a hanging bird.</p></div></div>
        <div className="green"><div><b className="num">{green.full} of {green.total}</b><p>singing birds paid $90 or more that day. <a className="link" href="#fooled">Three of them didn&apos;t last</a>.</p></div></div>
        <div><div><b className="num">{s.exact} of {s.total}</b><p>sales run by Solana in simulation landed within 1% of the quote Canary shows.</p></div></div>
      </div>

      <section id="ledger">
        <h2>Stamped on Solana before we knew</h2>
        <p>Anyone can claim they saw it coming. So we save a verdict on about 100 tokens and write the file&apos;s fingerprint into a Solana transaction. Change one letter and the fingerprint no longer matches. Then we come back after 1, 6 and 24 hours and ask what $100 of each one, at the price we saw, would sell for.</p>
        <p>{ledger.snapshots.length === 1 ? "One batch is stamped so far." : `${ledger.snapshots.length} batches are stamped so far.`} The recorder runs on a laptop, so they don&apos;t follow a strict schedule, and a check can land late.</p>
        <div className="ledger">{[...ledger.snapshots].reverse().map((x) => (
          <div className="panel" key={x.id}>
            <div className="bar"><h3>{day(x.at)}</h3><a className="link" href={`https://solscan.io/tx/${x.signature}`} target="_blank" rel="noreferrer">See the stamp on Solana</a></div>
            <dl className="rows">
              {x.checks.map((c) => {
                const [g, s, r] = c.levels, low = g.bad + s.bad + r.bad, none = g.none + s.none + r.none;
                return <div key={c.hours}><dt>{c.after === 1 ? "One hour" : `${c.after} hours`} later</dt><dd>{g.full} of {g.total} singing birds still paid $90 or more. {r.bad === low ? `All ${low}` : `${r.bad} of the ${low}`} that paid under half were hanging. {none > 0 && `${none} found no buyer: ${r.none} hanging, ${s.none} shivering and ${g.none} singing.`}</dd></div>;
              })}
              {(x.checks.at(-1)?.hours ?? 0) < 24 && <div><dt>Next check</dt><dd className="mute">{x.checks.length ? `${[6, 24].find((h) => h > x.checks.at(-1)!.hours)} hours` : "One hour"} after the stamp</dd></div>}
              <div><dt>Tokens judged</dt><dd className="num">{x.tokens}, with version {x.rules} of the rules</dd></div>
              <div><dt>Fingerprint</dt><dd className="num"><a className="link" href={`/ledger/${x.id}.json`} download>{x.sha256.slice(0, 10)}…{x.sha256.slice(-6)}</a></dd></div>
            </dl>
          </div>
        ))}</div>
      </section>

      <section id="fooled">
        <h2>The birds that fooled us</h2>
        <p>Ten birds sang in our first batch. By the next morning, three of those tokens were worth almost nothing. They had looked perfect: nobody could create more, the pool held up to $2 million, and ownership was spread out.</p>
        <p>Then we looked at who owned tokens like these. Thirty of the top wallets held the exact same amount. That isn&apos;t a crowd. It&apos;s most likely one person with thousands of wallets.</p>
        <p>So we taught Canary to spot it. On 11 December we checked 156 busy tokens. Our first rules called 25 of them clean, and 14 of those had a fake crowd. Today all 14 hang upside down, and only tokens CoinGecko has verified or lists can sing.</p>
        <p>One of the 14 still had $2.8 million in its pool when the new rule turned it red, at 05:30 UTC. Fifteen minutes later the pool was emptied, and its price went from $1.91 to $0.0005. <Link className="link" href="/token/pAQkvqWRPAiDc2ipJYpmHitKkYQTkUKFERas52kpump">See what is left of it</Link>.</p>
      </section>

      <section>
        <h2>What $100 of each token really sold for</h2>
        <p>Grouped by the bird, on the first afternoon. The bird was worked out from <a className="link" href={COINGECKO} target="_blank" rel="noreferrer">CoinGecko</a> data only. It did not get to see the sale quote.</p>
        <Bars rows={a.levels} label={(n) => BIRDS[n as keyof typeof BIRDS]} caption="Cash received for $100 of tokens, by Canary verdict" />
      </section>

      <section>
        <h2>The money in the pool decides</h2>
        <p>The same tokens, grouped by how much money is in their main pool. The older ones are the busiest pools of their size, so these are tokens people trade every day.</p>
        <Bars rows={proof.groups["100"]} label={(n) => (n === "minutes old" ? "Minutes old" : `Pool ${n}`)} caption="Cash received for $100 of tokens, by pool size" />
      </section>

      <section>
        <h2>The emptiest ones</h2>
        <p>Tap one to run the test again, live.</p>
        <div className="panel"><dl className="rows">
          {proof.worst.map((w) => <div key={w.mint}><dt><Link className="link" href={`/token/${w.mint}`}>{w.name}</Link></dt><dd className="num">$100 listed, {cash(w.cash)} back</dd></div>)}
        </dl></div>
      </section>

      <section>
        <h2>One hour later, almost nobody was there</h2>
        <p>Separately, we saved the verdict on {v.total} tokens minutes after they were created and came back an hour later. {quiet} of them had not seen a single trade in 30 minutes. Their prices were still on screen, most of them unchanged.</p>
        <p>The bird did not predict which ones would fall: {v.levels[0].halved} of {v.levels[0].total} hanging birds lost half their price, against {v.levels[1].halved} of {v.levels[1].total} shivering ones, and {v.levels[0].doubled} hanging birds doubled. Canary tells you whether you can get out. It doesn&apos;t forecast prices.</p>
      </section>

      <section>
        <h2>Where we were wrong, and what this doesn&apos;t show</h2>
        <ul className="reasons none">
          <li>A hanging bird isn&apos;t always unsellable. {red.full} of {red.total} still paid $90 or more. Some of those are red for other reasons, such as one person holding nearly everything.</li>
          <li>For our first few hours online, this page compared the cash with the price at the time of the check. A token that had crashed could still look fine. It now counts from the price when we judged it.</li>
          <li>{a.levels[1].none} shivering birds had no buyer for $100. That bird means &quot;be careful&quot;, not &quot;you can get out&quot;.</li>
          {s.misses.length > 0 && <li>{s.misses.length} simulated sales were off by more than 1%. {s.misses.every((m) => m.executed > m.quoted) ? "Each time the seller got more, because the price moved in between." : "Prices move in the seconds between the quote and the sale."}</li>}
          <li>The first batch and the tables below it come from our first set of rules. Since then we have loosened them for tokens whose issuer is known, and tightened them for fake crowds, low trust scores and tokens under a day old. The measurements are unchanged, and each batch says which version judged it.</li>
          <li>From version 5, a bird only sings after a live sale has been priced. So in later batches the singing birds are no longer judged from CoinGecko data alone.</li>
          <li>Only {s.total} of the {proof.sampled} tokens could be run on Solana. The rest had no holder we could find, or the sale was worth less than $1.</li>
          <li>The quotes came first and the birds up to 15 minutes later, so some newborns had already fallen when we judged them.</li>
          <li>&quot;No buyer found&quot; on a token minutes old can mean Jupiter hasn&apos;t listed it yet.</li>
          <li>{proof.left} tokens were left out because $100 was more than a quarter of every coin that exists, or a price was missing. Our first sample of 190 drew mostly popular tokens, where nearly everything sold fine, so we replaced it and kept the file.</li>
          <li>This is one afternoon and a small sample. A clean result is not a promise.</li>
        </ul>
      </section>

      <section>
        <h2>Check it yourself</h2>
        <p>For every token: CoinGecko gives the listed price, Jupiter gives a live quote, then a Solana node runs the sale from the public address of a wallet that holds it. Nothing is signed or sent. The scripts are in the repository.</p>
        <p className="row try">
          <a className="btn quiet" href="/proof-sales.jsonl" download>Sales data</a><a className="btn quiet" href="/proof-agreement.json" download>Verdict data</a><a className="btn quiet" href="/proof-verdicts.json" download>One-hour data</a><a className="btn quiet" href="/proof-first-run.jsonl" download>First sample</a><a className="btn quiet" href="/proof-fake-crowds.json" download>Fake crowds</a>
        </p>
      </section>
    </article>
  );
}
