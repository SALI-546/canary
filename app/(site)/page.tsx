import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon, SealCheckIcon } from "@phosphor-icons/react/ssr";
import { Bird } from "@/components/Bird";
import { Faq } from "@/components/Faq";
import { HeroDemo } from "@/components/HeroDemo";
import { CashOut, Ticker } from "@/components/Landing";
import { Roost } from "@/components/Roost";
import { SearchBox } from "@/components/SearchBox";
import { LevelIcon } from "@/components/Verdict";
import proof from "@/data/proof.json";
import { cash } from "@/lib/format";

const BIRDS = [
  ["green", "Singing", "Looks clean", "It passed every check we can run. Still not a promise."],
  ["amber", "Shivering", "Be careful", "Something's off, or it's too new to know. Read why first."],
  ["red", "Hanging", "Don't touch", "We found something serious. Stay away."],
] as const;
const DOTS = [["full", "paid $90 or more"], ["part", "paid $50 to $90"], ["bad", "paid under $50"], ["none", "no buyer"]] as const;
const NAMES = { green: "Singing", amber: "Shivering", red: "Hanging" } as const;
const FAQ = [
  ["Do I need an account or a wallet?", "No. Everything works straight away. Connecting a wallet only saves you from pasting your address, and Canary remembers it on this device."],
  ["Can Canary touch my money?", "No. It reads public information and never asks you to sign anything. If a page that looks like Canary asks for a signature or your secret phrase, leave."],
  ["Why can a price be wrong?", "A token's price is just its last trade. Selling takes real money from a shared pot, called a pool. If that pot is empty, the price stays on screen but nobody can pay you."],
  ["How does the sell test work?", "Canary asks Jupiter, Solana's largest exchange finder, what it would pay for your tokens right now. It's a live quote, not a sale. A quote can change in seconds and can't detect every trap."],
  ["Does a singing bird mean I should buy?", "No. It means the checks found nothing alarming. Prices can still fall, and new tricks appear every week."],
  ["Where does the data come from?", "Token prices, trades, owners and safety details come from the CoinGecko API. Wallet balances come from Solana itself."],
];

function Tool({ href, title, text, wide, children }: { href: string; title: string; text: string; wide?: boolean; children: React.ReactNode }) {
  return <Link href={href} className={`tool ${wide ? "wide" : ""}`}><span className="tool-art" aria-hidden="true">{children}</span><span className="tool-t"><h3>{title}<ArrowUpRightIcon size={18} weight="bold" aria-hidden /></h3><p>{text}</p></span></Link>;
}

export default function Home() {
  const worst = proof.worst.find((w) => w.name === "townsquare") ?? proof.worst[0]; // a real test, like every figure on this page
  const levels = proof.agreement.levels, bad = levels.reduce((t, l) => t + l.bad, 0);
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-t">
          <h1>Your token says $1,000. What would you <em>really</em> get?</h1>
          <p>Type any Solana token. Canary tries to sell it and tells you, in plain English, whether you&apos;d get your money back.</p>
          <SearchBox big placeholder="Token name or address" cta="Check it" />
          <p className="hero-try"><span>Free, no sign-up.</span> Try <Link href="/search?q=usdc">the USDC copies</Link> or <Link href="/wallet">your own wallet</Link>.</p>
        </div>
        <HeroDemo />
      </section>
      <Ticker />

      <section className="mid">
        <div className="sh"><h2>Today&apos;s biggest gainers. Could you cash out?</h2><p>They top the charts. So we tried to sell $100 of each one, just now.</p></div>
        <CashOut />
        <Link className="more" href="/explore/gainers">See all gainers <ArrowRightIcon size={16} weight="bold" aria-hidden /></Link>
      </section>

      <section>
        <div className="sh"><h2>Check it before it costs you</h2><p>Four tools, no account, nothing to sign.</p></div>
        <div className="tools">
          <Tool href="/sell" wide title="Sell test" text="Pick a token and an amount. See the cash you'd walk away with.">
            <span className="art-swap"><span><small>The price says</small><b>$100</b></span><i><ArrowRightIcon size={18} weight="bold" /></i><span className="red"><small>You&apos;d really get</small><b className="tone">{cash(worst.cash)}</b></span></span>
          </Tool>
          <Tool href="/wallet" title="Wallet check" text="What all your tokens would really sell for.">
            <span className="art-bars"><span><b>On paper</b><i style={{ width: "100%" }} /></span><span className="red"><b className="tone">If you sold</b><i style={{ width: "34%" }} /></span></span>
          </Tool>
          <Tool href="/search" title="Spot copies" text="Ten copies of USDC, one real one. Find it.">
            <span className="art-copies">{["USDC", "USDC", "USDC"].map((n, i) => <span key={i} className={i === 1 ? "on" : ""}><i />{n}{i === 1 && <SealCheckIcon size={20} weight="fill" />}</span>)}</span>
          </Tool>
          <Tool href="/explore/new" wide title="New tokens" text="Watch tokens appear minutes after they're created, each one already checked.">
            <span className="art-feed">{(["red", "amber", "red", "green"] as const).map((l, i) => <span key={i} className={l}><i /><u /><span className="chip"><LevelIcon level={l} />{l === "red" ? "Don't touch" : l === "amber" ? "Too early to tell" : "Looks clean"}</span></span>)}</span>
          </Tool>
        </div>
      </section>

      <section>
        <div className="sh"><h2>One bird, one answer</h2><p>You shouldn&apos;t need to read a chart to know when to walk away.</p></div>
        <div className="bcards three">{BIRDS.map(([l, t, lead, d]) => <div key={l} className={`bcard still ${l}`}><Roost level={l} /><b>{t}</b><span className="tone">{lead}</span><p>{d}</p></div>)}</div>
      </section>

      <section className="evidence">
        <div className="sh"><h2>We tried it on {proof.sampled} tokens</h2>
          <p>{levels[2].bad} of the {bad} that paid back less than half were hanging birds. All {levels[0].total} singing birds could be sold that day, but three were empty by morning. They had fake crowds of owners, and Canary <Link className="link" href="/proof#fooled">now checks for that</Link>.</p>
          <Link className="btn quiet" href="/proof">See the track record, misses included</Link></div>
        <div className="panel">
          <div className="dots">{levels.map((l) => (
            <div key={l.name}><p>{NAMES[l.name as keyof typeof NAMES]}<span className="num">{l.total}</span></p>
              <div role="img" aria-label={DOTS.map(([k, t]) => `${l[k]} ${t}`).join(", ")}>{DOTS.flatMap(([k, t]) => Array.from({ length: l[k] }, (_, i) => <i key={k + i} className={`p-${k}`} title={t} />))}</div></div>
          ))}</div>
          <p className="keys">{DOTS.map(([k, t]) => <span key={k}><i className={`p-${k}`} aria-hidden="true" />{t}</span>)}</p>
        </div>
      </section>

      <section className="split-faq"><div className="sh"><h2>Good questions</h2><p>Something else? <Link className="link" href="/guide">Read how it works</Link>.</p></div><Faq items={FAQ} /></section>

      <section className="cta">
        <div><h2>Ask the bird first.</h2><p>It takes five seconds and costs nothing.</p><SearchBox big placeholder="Token name or address" cta="Check it" /></div>
        <div className="cta-bird"><Bird level="green" perch={false} /></div>
      </section>
    </div>
  );
}
