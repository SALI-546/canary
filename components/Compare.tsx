"use client";
import Link from "next/link";
import { PlusIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { checks } from "@/lib/checks";
import { cash, price, usd } from "@/lib/format";
import type { Detail, ExitResult } from "@/lib/types";
import { usePoll } from "@/lib/usePoll";
import { Pic } from "./Pic";
import { Roost } from "./Roost";
import { Source } from "./Source";
import { SearchBox } from "./SearchBox";
import { paidTone } from "./SellBox";
import { Problem } from "./States";
import { Chip, sentence } from "./Verdict";

const MAX = 3;

function Column({ address, drop }: { address: string; drop: () => void }) {
  const { data: t, error, retry } = usePoll<Detail>(`/api/token/${address}`, 60_000);
  const { data: x } = usePoll<ExitResult>(`/api/exit/${address}?usd=1000`, 60_000);
  if (!t) return error ? <div><Problem text={error} retry={retry} /><button className="btn quiet" onClick={drop}>Remove</button></div> : <div className="skel" style={{ height: 620 }} role="status" aria-label="Checking" />;
  return (
    <article className={`cmp panel roosted ${t.verdict.level}`}>
      <Roost level={t.verdict.level} />
      <div className="cmp-top"><Pic src={t.image} name={t.name} /><span className="who-t"><b><Link href={`/token/${address}`}>{t.name}</Link></b><small>{t.symbol} · {price(t.price)}</small></span></div>
      <div className="cmp-say"><Chip verdict={t.verdict} /><p>{sentence(t.verdict.sentence)}</p></div>
      <div className={`cmp-sale ${paidTone(1000, x)}`}><span>$1,000 of it sells for</span><b className="num tone">{!x ? "…" : x.status === "ok" ? cash(x.cash!) : x.status === "no-route" ? "No buyer" : "n/a"}</b></div>
      <dl className="rows">
        {checks(t.signals, t.verdict).map((c) => <div key={c.q} className={c.tone}><dt>{c.q}</dt><dd className="tone num">{c.a}</dd></div>)}
        <div><dt>Holders</dt><dd className="num">{t.signals.holders?.toLocaleString("en-US") ?? "n/a"}</dd></div>
        <div><dt>Volume, 24 hours</dt><dd className="num">{t.volume24 === null ? "n/a" : usd(t.volume24)}</dd></div>
      </dl>
      <button className="btn quiet" onClick={drop}><XIcon size={16} weight="bold" aria-hidden />Remove</button>
    </article>
  );
}

export function Compare({ start, example }: { start: string[]; example: boolean }) {
  const [list, setList] = useState(start);
  const [touched, setTouched] = useState(!example);
  const save = (next: string[]) => { setList(next); setTouched(true); window.history.replaceState(null, "", next.length ? `/compare?a=${next.join(",")}` : "/compare"); };
  return (
    <>
      <div className="ph"><div><h1>Compare</h1><p>Put up to three tokens side by side.{!touched && " Here's an example: one you can sell, one you can't."}</p></div></div>
      <div className="cmps">
        {list.map((a) => <Column key={a} address={a} drop={() => save(list.filter((x) => x !== a))} />)}
        {list.length < MAX && (
          <div className="cmp-add"><PlusIcon size={28} aria-hidden /><b>Add a token</b><SearchBox placeholder="Name or address" onPick={(a) => { if (!list.includes(a)) save([...list, a]); }} /></div>
        )}
      </div>
      <Source />
    </>
  );
}
