"use client";
import Link from "next/link";
import { CaretDownIcon, CaretUpIcon, SealCheckIcon } from "@phosphor-icons/react/ssr";
import { useState, type ReactNode } from "react";
import { cash, change, price, toneOf, usd } from "@/lib/format";
import type { Token } from "@/lib/types";
import { birth } from "@/lib/usePoll";
import { POOL, type Level } from "@/lib/verdict";
import { Pic } from "./Pic";
import { Spark } from "./Spark";
import { Source } from "./Source";
import { Star } from "./Star";
import { Chip, sentence } from "./Verdict";

export type Held = Map<string, { value: number | null; cash: number | null }>;
type Col = { id: string; label: string; sort: (t: Token) => number | null; cell: (t: Token) => ReactNode };

const RANK: Record<Level, number> = { green: 0, amber: 1, red: 2 };
export const risk = (t: Token) => RANK[t.verdict.level] * 100 + t.verdict.reasons.length;
export const inPool = (t: Token) => (t.signals.liquidity === null || t.verdict.unknown.some((u) => u.startsWith(POOL)) ? null : Math.max(0, t.signals.liquidity));
const money = (n: number | null) => (n === null ? "n/a" : usd(n));
const Move = ({ n }: { n: number | null }) => <span className={`tone ${toneOf(n)}`}>{change(n)}</span>;

function Trades({ t }: { t: Token }) {
  const buys = t.signals.buys ?? 0, sells = t.signals.sells ?? 0;
  if (!buys && !sells) return <span className="mute">None</span>;
  return <span title={`${buys} buys and ${sells} sells in the last hour`}>{(buys + sells).toLocaleString("en-US")}
    <i className="ratio" aria-hidden="true"><i style={{ flexGrow: buys || 0.001 }} /><i style={{ flexGrow: sells || 0.001 }} /></i></span>;
}

const LIVE: Col[] = [
  { id: "price", label: "Price", sort: (t) => t.price, cell: (t) => <>{price(t.price)}<small className="under"><Move n={t.signals.changeH24 ?? t.signals.changeH1} /></small></> },
  { id: "h1", label: "1h", sort: (t) => t.signals.changeH1, cell: (t) => <Move n={t.signals.changeH1} /> },
  { id: "h24", label: "24h", sort: (t) => t.signals.changeH24, cell: (t) => <Move n={t.signals.changeH24} /> },
  { id: "pool", label: "In the pool", sort: inPool, cell: (t) => <span className={(inPool(t) ?? Infinity) < 1000 ? "tone red" : ""}>{money(inPool(t))}</span> },
  { id: "volume", label: "Volume 24h", sort: (t) => t.volume24, cell: (t) => money(t.volume24) },
  { id: "trades", label: "Trades 1h", sort: (t) => (t.signals.buys ?? 0) + (t.signals.sells ?? 0), cell: (t) => <Trades t={t} /> },
  { id: "spark", label: "Trend", sort: () => null, cell: (t) => <Spark points={t.spark} /> },
];

function owned(held: Held): Col[] {
  const of = (t: Token) => held.get(t.address);
  const kept = (t: Token) => { const h = of(t); return h?.cash == null || !h.value ? null : h.cash / h.value; };
  return [
    { id: "value", label: "On paper", sort: (t) => of(t)?.value ?? null, cell: (t) => (of(t)?.value == null ? "n/a" : cash(of(t)!.value!)) },
    { id: "cash", label: "If sold", sort: (t) => of(t)?.cash ?? null, cell: (t) => {
      const h = of(t), k = kept(t);
      return <span className={`tone ${k === null ? "none" : k < 0.5 ? "red" : k < 0.9 ? "amber" : "green"}`}>{h?.cash == null ? "n/a" : h.cash === 0 ? "No buyer" : cash(h.cash)}</span>;
    } },
    { id: "kept", label: "You keep", sort: kept, cell: (t) => (kept(t) === null ? "n/a" : `${Math.round(Math.min(1, kept(t)!) * 100)}%`) },
  ];
}

/** Every list of tokens on the site. Columns drop out as the space shrinks; on a phone each row becomes a card. */
export function TokenTable({ tokens, now, held, caption = "Tokens" }: { tokens: Token[]; now: number; held?: Held; caption?: string }) {
  const [by, setBy] = useState<{ id: string; up: boolean } | null>(null);
  const cols = held ? owned(held) : LIVE;
  const sorts: Record<string, Col["sort"]> = { ...Object.fromEntries(cols.map((c) => [c.id, c.sort])), verdict: risk, who: (t) => (t.createdAt ? Date.parse(t.createdAt) : null) };
  const rows = by ? [...tokens].sort((a, b) => {
    const x = sorts[by.id](a), y = sorts[by.id](b);
    return x === null ? 1 : y === null ? -1 : by.up ? x - y : y - x;
  }) : tokens;
  const head = (id: string, label: string) => {
    const on = by?.id === id;
    return (
      <th key={id} scope="col" className={`c-${id}`} aria-sort={on ? (by.up ? "ascending" : "descending") : undefined}>
        {id === "spark" ? label : <button onClick={() => setBy(!on ? { id, up: false } : by.up ? null : { id, up: true })}>{label}{on && (by.up ? <CaretUpIcon size={12} weight="bold" aria-hidden /> : <CaretDownIcon size={12} weight="bold" aria-hidden />)}</button>}
      </th>
    );
  };

  return (
    <div className="tt panel flush">
      <table className={held ? "held" : ""}>
        <caption className="sr">{caption}</caption>
        <thead><tr><th className="c-star"><span className="sr">Watch</span></th>{head("who", "Token")}{head("verdict", "Canary says")}{cols.map((c) => head(c.id, c.label))}</tr></thead>
        <tbody>{rows.map((t) => (
          <tr key={t.address} className={t.verdict.level}>
            <td className="c-star"><Star address={t.address} name={t.name} /></td>
            <td className="c-who"><Link href={`/token/${t.address}`} prefetch={false}>
              <Pic src={t.image} name={t.name} />
              <span className="who-t"><b>{t.name}{t.signals.listed && <SealCheckIcon size={15} weight="fill" aria-label="Listed on CoinGecko" />}</b><small>{birth(t.createdAt, now, t.signals.listed || t.signals.verified) || t.symbol}</small></span>
            </Link></td>
            <td className="c-verdict"><div><Chip verdict={t.verdict} /><p title={sentence(t.verdict.sentence)}>{sentence(t.verdict.sentence)}</p></div></td>
            {cols.map((c) => <td key={c.id} className={`num c-${c.id}`} data-label={c.label}>{c.cell(t)}</td>)}
          </tr>
        ))}</tbody>
      </table>
      <Source>{!held && " Lists run the live sell test only on tokens about to be called clean. Open a token for the full check."}</Source>
    </div>
  );
}

/** Short list for side panels. */
export function MiniList({ tokens }: { tokens: Token[] }) {
  return (
    <ul className="mini">{tokens.map((t) => (
      <li key={t.address} className={t.verdict.level}><Link href={`/token/${t.address}`} prefetch={false}>
        <Pic src={t.image} name={t.name} />
        <span className="who-t"><b>{t.name}</b><small className="tone">{t.verdict.lead}</small></span>
        <span className="num end"><b>{price(t.price)}</b><small><Move n={t.signals.changeH24 ?? t.signals.changeH1} /></small></span>
      </Link></li>
    ))}</ul>
  );
}
