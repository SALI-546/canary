"use client";
import Link from "next/link";
import { ArrowRightIcon, ChartBarIcon, EggIcon, FireIcon, TrendUpIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { change, usd } from "@/lib/format";
import type { Token, View } from "@/lib/types";
import { birth, usePoll } from "@/lib/usePoll";
import type { Level } from "@/lib/verdict";
import { BIRDS, BirdCards } from "./BirdCards";
import { Pic } from "./Pic";
import { ListSkeleton, Problem } from "./States";
import { inPool, TokenTable } from "./TokenTable";

const COPY = {
  new: ["New tokens", "Created minutes ago and already checked.", EggIcon],
  trending: ["Trending", "What Solana is trading right now.", FireIcon],
  gainers: ["Top gainers", "Today's biggest rises. Look at the pool before the percentage.", TrendUpIcon],
  busiest: ["Most traded", "The most money changing hands in 24 hours.", ChartBarIcon],
} as const;

const born = (t: Token) => (t.createdAt ? Date.parse(t.createdAt) : 0);

/** One token worth a second look, and why. */
function pickSpot(view: View, list: Token[]): { token: Token; title: string; big: string; line: string } | null {
  if (!list.length) return null;
  const empty = (t: Token) => (inPool(t) === null ? "Its pool hasn't been measured" : inPool(t)! < 1 ? "Less than $1 in its pool" : `Only ${usd(inPool(t)!)} in its pool`);
  if (view === "gainers") {
    const token = list[0];
    return { token, title: "Up the most today", big: change(token.signals.changeH24), line: (inPool(token) ?? 0) < 25_000 ? empty(token) : `${usd(inPool(token)!)} in its pool` };
  }
  if (view === "busiest") {
    const odd = [...list].filter((t) => inPool(t) !== null).sort((a, b) => (b.volume24 ?? 0) / (inPool(b)! + 1) - (a.volume24 ?? 0) / (inPool(a)! + 1))[0] ?? list[0];
    return { token: odd, title: "Doesn't add up", big: `${usd(odd.volume24 ?? 0)} traded`, line: empty(odd) };
  }
  if (view === "trending") return { token: list[0], title: "Number one right now", big: list[0].name, line: `${usd(list[0].volume24 ?? 0)} traded today` };
  return { token: list[0], title: "Newest arrival", big: list[0].name, line: birth(list[0].createdAt, Date.now()) };
}

export function Spot({ view, list }: { view: View; list: Token[] | null }) {
  const spot = list && pickSpot(view, list);
  if (!spot) return <div className="spot skel" />;
  return (
    <Link className="spot" href={`/token/${spot.token.address}`}>
      <small>{spot.title}</small>
      <span className="spot-row"><Pic src={spot.token.image} name={spot.token.name} /><b>{spot.big}</b></span>
      <span className="mute">{spot.line}</span><ArrowRightIcon size={18} className="go" aria-hidden />
    </Link>
  );
}

export function Explore({ view, show }: { view: View; show: Level | null }) {
  const [only, setOnly] = useState<Level | null>(show);
  const { data, error, now, retry } = usePoll<Token[]>(`/api/feed?mode=${view}`, 60_000);
  const all = data && (view === "new" ? [...data].sort((a, b) => born(b) - born(a)) : data);
  const list = all && (only ? all.filter((t) => t.verdict.level === only) : all);
  const [title, sub] = COPY[view];
  return (
    <>
      <div className="ph"><div><h1>{title}</h1><p>{sub}</p></div>
        <nav className="pills" aria-label="Lists">{(Object.keys(COPY) as View[]).map((k) => {
          const I = COPY[k][2];
          return <Link key={k} href={`/explore/${k}`} aria-current={k === view ? "page" : undefined}><I size={17} weight={k === view ? "fill" : "regular"} aria-hidden />{COPY[k][0]}</Link>;
        })}</nav>
      </div>
      <div className="bcards">
        <BirdCards tokens={all} on={only} pick={setOnly} />
        <Spot view={view} list={all} />
      </div>
      {error && data && <p className="err" role="status">{error} Showing the last update.</p>}
      {error && !data && <Problem text={error} retry={retry} />}
      {!data && !error && <ListSkeleton rows={10} />}
      {list && (list.length ? <TokenTable tokens={list} now={now} caption={title} />
        : <div className="note"><p>{only ? `No ${BIRDS[only]} tokens here right now.` : "No tokens right now."}</p><button className="btn quiet" onClick={only ? () => setOnly(null) : retry}>{only ? "Show all" : "Try again"}</button></div>)}
    </>
  );
}
