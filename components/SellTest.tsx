"use client";
import Link from "next/link";
import { useState } from "react";
import type { Detail, Token } from "@/lib/types";
import { usePoll } from "@/lib/usePoll";
import { Pic } from "./Pic";
import { Roost } from "./Roost";
import { Source } from "./Source";
import { SearchBox } from "./SearchBox";
import { Ladder, SellBox } from "./SellBox";
import { Problem } from "./States";
import { Chip, sentence } from "./Verdict";

function Result({ address }: { address: string }) {
  const { data: t, error, retry } = usePoll<Detail>(`/api/token/${address}`, 60_000);
  if (!t) return error ? <Problem text={error} retry={retry} /> : <div className="sellgrid"><div className="skel" style={{ height: 480 }} /><div className="skel" style={{ height: 360 }} /></div>;
  return (
    <div className="sellgrid">
      <SellBox token={t} red={t.verdict.level === "red"} />
      <div className="stack">
        <Link href={`/token/${address}`} className={`vcard panel roosted ${t.verdict.level}`}>
          <Roost level={t.verdict.level} />
          <Chip verdict={t.verdict} /><p>{sentence(t.verdict.sentence)}</p><span className="link">See the full check on {t.name}</span>
        </Link>
        <Ladder address={address} />
        <Source />
      </div>
    </div>
  );
}

export function SellTest({ start, example }: { start: string; example: boolean }) {
  const [picked, setPicked] = useState(start);
  const hot = usePoll<Token[]>("/api/feed?mode=trending", 120_000).data?.slice(0, 5);
  const pick = (a: string) => { setPicked(a); window.history.replaceState(null, "", `/sell?token=${a}`); };
  return (
    <>
      <div className="ph"><div><h1>Sell test</h1><p>Pick a token and an amount. See what you&apos;d get if you sold it right now.{example && picked === start && " Here's an example."}</p></div></div>
      <div className="picker"><SearchBox placeholder="Which token?" onPick={pick} />
        {hot && <div className="chips"><span className="mute">Trending</span>{hot.map((t) => <button key={t.address} aria-pressed={t.address === picked} onClick={() => pick(t.address)}><Pic src={t.image} name={t.name} />{t.symbol}</button>)}</div>}
      </div>
      <Result key={picked} address={picked} />
    </>
  );
}
