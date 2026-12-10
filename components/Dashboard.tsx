"use client";
import Link from "next/link";
import { ArrowRightIcon, FireIcon, SealCheckIcon, StarIcon, WalletIcon } from "@phosphor-icons/react/ssr";
import { cash } from "@/lib/format";
import type { Token, WalletReport } from "@/lib/types";
import { openConnect, useAccount } from "@/lib/useAccount";
import { usePoll } from "@/lib/usePoll";
import { useWatchlist } from "@/lib/useWatchlist";
import { BirdCards } from "./BirdCards";
import { Spot } from "./Explore";
import { ListSkeleton, Problem } from "./States";
import { MiniList, TokenTable } from "./TokenTable";

const born = (t: Token) => (t.createdAt ? Date.parse(t.createdAt) : 0);

function Money({ address }: { address: string }) {
  const { data, error } = usePoll<WalletReport>(`/api/wallet/${address}`, 300_000);
  if (!data) return <p className="mute">{error || "Adding up your tokens…"}</p>;
  const known = data.holdings.filter((h) => h.cash !== null && h.value !== null);
  if (!known.length) return <p className="mute">{data.holdings.length ? "Live quotes are busy. Try again in a minute." : "No tokens with a market price in this wallet."}</p>;
  const paper = known.reduce((s, h) => s + h.value!, 0), real = known.reduce((s, h) => s + h.cash!, 0);
  return <dl className="rows"><div><dt>The prices say</dt><dd className="num">{cash(paper)}</dd></div><div className={real / paper < 0.8 ? "red" : real / paper < 0.95 ? "amber" : "green"}><dt>You&apos;d really get</dt><dd className="num tone">{cash(real)}</dd></div></dl>;
}

function WalletCard() {
  const account = useAccount();
  return (
    <section className="panel walletcard">
      <div className="bar"><h2><WalletIcon size={19} weight="fill" aria-hidden />Your wallet</h2>{account && <Link className="more" href="/wallet">Open</Link>}</div>
      {account ? <Money key={account} address={account} /> : (
        <><p>See what your tokens would really sell for, not what they claim.</p>
          <div className="row"><button className="btn" onClick={openConnect}>Connect wallet</button><Link className="btn quiet" href="/wallet">Paste an address</Link></div></>
      )}
    </section>
  );
}

function Watched() {
  const { list } = useWatchlist();
  return (
    <section className="panel">
      <div className="bar"><h2><StarIcon size={19} weight="fill" aria-hidden />Watchlist</h2>{list.length > 0 && <Link className="more" href="/watchlist">See all</Link>}</div>
      {list.length ? <WatchedList addresses={list.slice(0, 4)} /> : <p className="mute">Star a token and its bird will keep watch here.</p>}
    </section>
  );
}
function WatchedList({ addresses }: { addresses: string[] }) {
  const { data, error } = usePoll<Token[]>(`/api/check?a=${[...addresses].sort().join(",")}`, 60_000);
  return data ? <MiniList tokens={data} /> : <p className="mute">{error || "Checking…"}</p>;
}

export function Dashboard({ recorded, sampled }: { recorded: number; sampled: number }) {
  const fresh = usePoll<Token[]>("/api/feed?mode=new", 60_000);
  const hot = usePoll<Token[]>("/api/feed?mode=trending", 60_000);
  const up = usePoll<Token[]>("/api/feed?mode=gainers", 300_000).data;
  const list = fresh.data && [...fresh.data].sort((a, b) => born(b) - born(a));
  return (
    <>
      <div className="ph"><div><h1>Overview</h1><p>{list ? `Of the last ${list.length} tokens born on Solana:` : "Checking the newest tokens on Solana…"}</p></div></div>
      <div className="bcards">
        <BirdCards tokens={list} />
        <Spot view="gainers" list={up} />
      </div>

      <div className="dash">
        <section aria-label="Newest tokens">
          <div className="bar"><h2><i className="live" aria-hidden="true" />Just born</h2><Link className="more" href="/explore/new">See all <ArrowRightIcon size={15} weight="bold" aria-hidden /></Link></div>
          {fresh.error && !list ? <Problem text={fresh.error} retry={fresh.retry} /> : !list ? <ListSkeleton /> : <TokenTable tokens={list.slice(0, 10)} now={fresh.now} caption="Newest tokens" />}
        </section>
        <div className="stack">
          <WalletCard />
          <section className="panel">
            <div className="bar"><h2><FireIcon size={19} weight="fill" aria-hidden />Trending</h2><Link className="more" href="/explore/trending">See all</Link></div>
            {hot.data ? <MiniList tokens={hot.data.slice(0, 5)} /> : <p className="mute">{hot.error || "Loading…"}</p>}
          </section>
          <Watched />
          <Link href="/proof" className="panel record">
            <SealCheckIcon size={30} weight="fill" aria-hidden />
            <span><b>We keep score in public</b><small>{recorded} verdicts stamped on Solana, {sampled} sales tested, misses included.</small></span>
          </Link>
        </div>
      </div>
    </>
  );
}
