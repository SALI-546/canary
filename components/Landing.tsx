"use client";
import Link from "next/link";
import { cash, change, usd } from "@/lib/format";
import type { ExitResult, Token } from "@/lib/types";
import { birth, usePoll } from "@/lib/usePoll";
import { Pic } from "./Pic";
import { paidTone } from "./SellBox";
import { Source } from "./Source";
import { Problem } from "./States";
import { inPool } from "./TokenTable";
import { LevelIcon } from "./Verdict";

/** Real newborns with their verdicts, drifting past. Stops on hover and for people who prefer less motion. */
export function Ticker() {
  const { data, now } = usePoll<Token[]>("/api/feed?mode=new", 60_000);
  const list = data?.slice(0, 14);
  const strip = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined}>{list!.map((t) => (
      <li key={t.address} className={t.verdict.level}><Link href={`/token/${t.address}`} prefetch={false} tabIndex={hidden ? -1 : undefined}>
        <Pic src={t.image} name={t.name} /><b>{t.name}</b><span className="mute">{birth(t.createdAt, now)}</span><span className="tone"><LevelIcon level={t.verdict.level} />{t.verdict.lead}</span>
      </Link></li>
    ))}</ul>
  );
  return <div className="ticker" aria-label="Tokens created in the last few minutes">{list && <div>{strip(false)}{strip(true)}</div>}</div>;
}

function Row({ t }: { t: Token }) {
  const { data: x, error } = usePoll<ExitResult>(`/api/exit/${t.address}?usd=100`, 300_000);
  const pool = inPool(t);
  return (
    <li className={paidTone(100, x)}><Link href={`/token/${t.address}`} prefetch={false}>
      <span className="co-who"><Pic src={t.image} name={t.name} /><span className="who-t"><b>{t.name}</b><small>{t.symbol}</small></span></span>
      <span className="num tone green" data-label="Up today">{change(t.signals.changeH24)}</span>
      <span className="num" data-label="In the pool">{pool === null ? "n/a" : usd(pool)}</span>
      <span className="num" data-label="The price says">$100</span>
      <b className="num tone" data-label="You'd get">{x ? (x.status === "ok" ? cash(x.cash!) : x.status === "no-route" ? "No buyer" : x.status === "too-big" ? "Too few coins" : "n/a") : error ? "n/a" : "…"}</b>
    </Link></li>
  );
}

/** Today's five biggest rises, each sold for real money on paper. */
export function CashOut() {
  const { data, error, retry } = usePoll<Token[]>("/api/feed?mode=gainers", 300_000);
  if (error && !data) return <Problem text={error} retry={retry} />;
  if (!data) return <div className="cashout skel" />;
  return (
    <div className="cashout panel flush">
      <p aria-hidden="true"><span>Token</span><span>Up today</span><span>In the pool</span><span>The price says</span><span>You&apos;d get</span></p>
      <ul>{data.slice(0, 5).map((t) => <Row key={t.address} t={t} />)}</ul>
      <Source />
    </div>
  );
}
