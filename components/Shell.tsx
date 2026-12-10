"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import type { Icon } from "@phosphor-icons/react";
import {
  BookOpenIcon, ChartBarIcon, CopyIcon, DotsThreeIcon, EggIcon, FireIcon, HandCoinsIcon, ScalesIcon, SealCheckIcon,
  SidebarSimpleIcon, SquaresFourIcon, StarIcon, TrendUpIcon, WalletIcon, XIcon,
} from "@phosphor-icons/react/ssr";
import { change, price, toneOf } from "@/lib/format";
import type { Market } from "@/lib/types";
import { usePoll } from "@/lib/usePoll";
import { toggleSide } from "@/lib/useSide";
import { useWatchlist } from "@/lib/useWatchlist";
import { Bird, Mark } from "./Bird";
import { Connect } from "./Connect";
import { COINGECKO } from "./Source";
import { SearchBox } from "./SearchBox";

type Item = [href: string, label: string, icon: Icon];
const NAV: { title?: string; items: Item[] }[] = [
  { items: [["/dashboard", "Overview", SquaresFourIcon]] },
  { title: "Explore", items: [["/explore/new", "New tokens", EggIcon], ["/explore/trending", "Trending", FireIcon], ["/explore/gainers", "Top gainers", TrendUpIcon], ["/explore/busiest", "Most traded", ChartBarIcon]] },
  { title: "Check", items: [["/sell", "Sell test", HandCoinsIcon], ["/compare", "Compare", ScalesIcon], ["/search", "Spot copies", CopyIcon]] },
  { title: "Yours", items: [["/wallet", "My wallet", WalletIcon], ["/watchlist", "Watchlist", StarIcon]] },
  { title: "Trust", items: [["/proof", "Track record", SealCheckIcon], ["/guide", "How it works", BookOpenIcon]] },
];
const TABS: Item[] = [["/dashboard", "Overview", SquaresFourIcon], ["/explore/new", "Explore", EggIcon], ["/sell", "Sell test", HandCoinsIcon], ["/wallet", "Wallet", WalletIcon]];

function Menu({ onPick }: { onPick?: () => void }) {
  const path = usePathname(), { list } = useWatchlist();
  return (
    <nav className="menu" aria-label="Main">
      {NAV.map((g, i) => (
        <div key={i}>
          {g.title && <p>{g.title}</p>}
          {g.items.map(([href, label, I]) => {
            const here = path === href;
            return (
              <Link key={href} href={href} aria-current={here ? "page" : undefined} title={label} onClick={onPick}>
                <I size={20} weight={here ? "fill" : "regular"} aria-hidden /><span>{label}</span>
                {href === "/watchlist" && list.length > 0 && <em className="num">{list.length}</em>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Sol() {
  const { data } = usePoll<Market>("/api/market", 60_000);
  if (!data?.sol) return null;
  return <p className="sol num"><span className="mute">SOL</span> {price(data.sol)} <span className={`tone ${toneOf(data.change)}`}>{change(data.change)}</span></p>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const more = useRef<HTMLDialogElement>(null);
  const shut = () => more.current?.close();
  return (
    <div className="shell">
      <aside className="side">
        <div className="side-top"><Link href="/" className="brand"><Mark /><span>Canary</span></Link>
          <button className="icon-btn" onClick={toggleSide} aria-label="Fold or unfold the menu"><SidebarSimpleIcon size={20} aria-hidden /></button></div>
        <Menu />
        <Link href="/guide" className="perched">
          <Bird level="green" perch={false} />
          <b>A price is a promise.</b>
          <span>I check who can keep it.</span>
        </Link>
      </aside>

      <div className="stage">
        <header className="topbar">
          <Link href="/" className="brand only-small" aria-label="Canary home"><Mark /></Link>
          <SearchBox hotkey />
          <Sol />
          <Connect />
        </header>
        <main className="page" id="main">{children}</main>
        <footer className="strip">
          <span><i className="live" aria-hidden="true" />Powered by <a href={COINGECKO} target="_blank" rel="noreferrer">CoinGecko API</a></span>
          <span>Quotes by <a href="https://jup.ag" target="_blank" rel="noreferrer">Jupiter</a></span>
          <span className="grow">Not financial advice</span>
          <Link href="/proof">Track record</Link><Link href="/privacy">Privacy and terms</Link>
        </footer>
      </div>

      <nav className="tabs" aria-label="Main, small screens">
        {TABS.map(([href, label, I]) => {
          const here = href.startsWith("/explore") ? path.startsWith("/explore") : path === href;
          return <Link key={href} href={href} aria-current={here ? "page" : undefined}><I size={22} weight={here ? "fill" : "regular"} aria-hidden />{label}</Link>;
        })}
        <button onClick={() => more.current?.showModal()}><DotsThreeIcon size={22} weight="bold" aria-hidden />More</button>
      </nav>
      <dialog ref={more} className="drawer" aria-label="Menu" onClick={(e) => { if (e.target === more.current) shut(); }}>
        <div><div className="side-top"><span className="brand"><Mark /><span>Canary</span></span><button className="icon-btn" onClick={shut} aria-label="Close menu"><XIcon size={20} aria-hidden /></button></div><Menu onPick={shut} /></div>
      </dialog>
    </div>
  );
}
