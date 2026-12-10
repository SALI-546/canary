import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { Mark } from "./Bird";
import { Connect } from "./Connect";

export function SiteHeader() {
  return (
    <header className="sitehead"><div className="wrap">
      <Link href="/" className="brand"><Mark /><span>Canary</span></Link>
      <nav aria-label="Main"><Link href="/explore/new">Explore</Link><Link href="/sell">Sell test</Link><Link href="/wallet">Check a wallet</Link><Link href="/proof">Track record</Link></nav>
      <Connect />
      <Link href="/dashboard" className="btn">Open app <ArrowRightIcon size={16} weight="bold" aria-hidden /></Link>
    </div></header>
  );
}
