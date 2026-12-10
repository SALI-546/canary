import Link from "next/link";
import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Mark } from "./Bird";
import { COINGECKO } from "./Source";

const COLS: [string, [string, string][]][] = [
  ["Explore", [["/explore/new", "New tokens"], ["/explore/trending", "Trending"], ["/explore/gainers", "Top gainers"], ["/explore/busiest", "Most traded"]]],
  ["Check", [["/sell", "Sell test"], ["/compare", "Compare tokens"], ["/search", "Spot copies"], ["/wallet", "Check a wallet"]]],
  ["Canary", [["/proof", "Track record"], ["/guide", "How it works"], ["/privacy", "Privacy and terms"]]],
];
const SOURCES = [[COINGECKO, "CoinGecko API", "Prices, pools, owners and safety data"], ["https://jup.ag", "Jupiter", "Live sale quotes"], ["https://solana.com", "Solana", "Wallet balances and simulations"]];

export function Footer() {
  return (
    <footer className="foot"><div className="wrap">
      <div className="foot-main">
        <div>
          <p className="brand"><Mark size={36} /><span>Canary</span></p>
          <p>Miners took canaries underground because the bird noticed danger first. This one watches Solana tokens.</p>
        </div>
        {COLS.map(([title, links]) => <nav key={title} aria-label={title}><h2>{title}</h2>{links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</nav>)}
      </div>
      <div className="sources">
        {SOURCES.map(([href, name, what]) => <a key={href} href={href} target="_blank" rel="noreferrer"><span><b>{name}</b><small>{what}</small></span><ArrowUpRightIcon size={18} aria-hidden /></a>)}
      </div>
      <p className="legal">Canary explains public data. It isn&apos;t financial advice, and a clean result doesn&apos;t mean a token is safe to buy.</p>
    </div></footer>
  );
}
