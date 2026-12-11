import { BirdIcon, CoinsIcon, HandCoinsIcon, LightningIcon } from "@phosphor-icons/react/ssr";
import { Faq } from "@/components/Faq";
import { Roost } from "@/components/Roost";

export const metadata = { title: "How it works", description: "What the birds mean, how Canary decides, and the words you'll run into." };

const BIRDS = [
  ["green", "It's singing", "Looks clean", "Nothing alarming came up. It still isn't a promise: prices can fall."],
  ["amber", "It's shivering", "Risky", "Something is off, or the token is too new to know. Read the reason first."],
  ["red", "It's hanging", "Don't touch", "We found something serious, like an empty pool or a trap. Stay away."],
] as const;
const STEPS = [
  [CoinsIcon, "We read the signals", "CoinGecko tells us how much money is in the pool, who owns the token and what its team can still do to it."],
  [HandCoinsIcon, "We try to sell it", "We ask Solana's exchanges what they'd pay for $100 of it right now. It's only a question: nothing is sold."],
  [BirdIcon, "The bird decides", "One sentence, one colour. Anything we couldn't check is listed, and never counted as good news."],
  [LightningIcon, "Solana can prove it", "Press “Prove it on Solana” and the network runs the sale without sending it, so you see the exact amount."],
] as const;
const WORDS = [
  ["Token", "A digital coin. On Solana anyone can create one in a minute, and thousands appear every day."],
  ["Pool", "A shared pot of money that buyers and sellers trade against. No money in the pot, no sale."],
  ["Holder", "Someone who owns the token. If ten people own nearly all of it, one of them selling can crash the price."],
  ["Fake crowd", "One person hiding behind many wallets, so a token looks popular. Wallets that hold the exact same amount give it away."],
  ["Mint authority", "The power to create more of a token. If the team kept it, they can make yours worth less."],
  ["Freeze authority", "The power to lock tokens inside your wallet so you can't move them."],
  ["Honeypot", "A trap: you can buy the token, but you can't sell it."],
  ["Launchpad", "A site where new tokens start out. A token graduates when enough people buy in."],
  ["Long tail", "The millions of small tokens most price sites ignore. That's where Canary looks."],
  ["$0.0₅28", "How a tiny price is written. The small 5 counts the zeros after the point, so this is $0.0000028."],
];
const FAQ = [
  ["Can Canary touch my money?", "No. It reads public information and never asks you to sign anything. If a page that looks like Canary asks for a signature or a secret phrase, leave."],
  ["Why does it say “n/a”?", "We couldn't get that number, and we'd rather say so than guess."],
  ["Why is a famous token not green?", "Some keep powers by design. A tokenized dollar, for example, can be frozen by the company behind it. Canary tells you the catch, then you decide."],
  ["Can the bird be wrong?", "Yes. It can miss a brand new trick, and it can be too strict. We publish how often on the track record page."],
  ["Why does a list say one thing and the token's page another?", "A list would need one live sale quote per row, so it runs the sell test only on tokens about to be called clean. The token's page always runs it, and a failed sale can turn a shivering bird upside down."],
];

export default function Page() {
  return (
    <div className="doc">
      <div className="ph"><div><h1>How it works</h1><p>Miners took canaries underground because the bird noticed danger first.</p></div></div>
      <div className="bcards three">{BIRDS.map(([l, t, lead, d]) => <div key={l} className={`bcard still ${l}`}><Roost level={l} /><b>{t}</b><span className="tone">{lead}</span><p>{d}</p></div>)}</div>
      <section><h2>How the bird decides</h2>
        <ol className="steps">{STEPS.map(([I, t, d]) => <li key={t} className="panel"><I size={26} weight="duotone" aria-hidden /><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
      <section><h2>Words you&apos;ll run into</h2><dl className="words panel">{WORDS.map(([w, d]) => <div key={w}><dt>{w}</dt><dd>{d}</dd></div>)}</dl></section>
      <section><h2>Questions</h2><Faq items={FAQ} /></section>
    </div>
  );
}
