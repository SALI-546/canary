"use client";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { cash, change, price, toneOf } from "@/lib/format";
import type { Candle, Detail, ExitResult } from "@/lib/types";
import { usePoll } from "@/lib/usePoll";
import { Pic } from "./Pic";
import { Roost } from "./Roost";
import { Source } from "./Source";
import { sentence } from "./Verdict";

// Three real tokens, read live. ACR's developer emptied its pool on 9 December 2026, yet the chart still climbs.
const TOKENS = [
  { label: "Emptied pool", address: "78P8rzCF4zJmEXVzLn6HT3Ph831CM7qmhsFFpf8c93aJ", pool: "DkRGxzA6FpbvYNi4dJhBtCvbMZmC3qNX8xAhdiibhgYN", frame: "5m" },
  { label: "No buyers", address: "8NCVy1vpbu5TqyUGKXAK1rJfi8qDjZg9QAc15iuLERY", pool: "", frame: "1h" },
  { label: "Healthy", address: "9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump", pool: "", frame: "4h" },
];

function Curve({ pool, frame }: { pool: string; frame: string }) {
  const { data } = usePoll<Candle[]>(`/api/chart/${pool}?frame=${frame}`, 300_000);
  const c = data?.filter((k) => k[4] > 0);
  if (!c || c.length < 2) return <div className="demochart" />;
  const logs = c.map((k) => Math.log(k[4])), lo = Math.min(...logs), hi = Math.max(...logs);
  const pts = logs.map((v, i) => `${((i / (logs.length - 1)) * 400).toFixed(1)},${(140 - ((v - lo) / (hi - lo || 1)) * 125).toFixed(1)}`).join(" ");
  const color = logs[logs.length - 1] >= logs[0] ? "var(--green)" : "var(--red)";
  return (
    <svg className="demochart drawn" viewBox="0 0 400 150" preserveAspectRatio="none" role="img" aria-label="Price chart">
      <defs><linearGradient id="curve" x1="0" x2="0" y1="0" y2="1"><stop stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <polygon points={`0,150 ${pts} 400,150`} fill="url(#curve)" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

function Card({ demo }: { demo: (typeof TOKENS)[number] }) {
  const { data: t, error } = usePoll<Detail>(`/api/token/${demo.address}`, 300_000);
  const { data: x, error: noSale } = usePoll<ExitResult>(`/api/exit/${demo.address}?usd=1000`, 300_000);
  const pool = demo.pool || t?.pool;
  if (error && !t) return <div className="demo none"><p className="mute">{error}</p></div>;
  if (!t || (!x && !noSale)) return <div className="demo skel" role="status" aria-label="Loading the example" />;
  const paid = x?.status === "ok" ? cash(x.cash!) : x?.status === "no-route" ? "No buyer" : "n/a";
  const tone = x?.status === "no-route" ? "red" : t.verdict.level;
  const day = t.changes[3];
  return (
    <Link href={`/token/${demo.address}`} className={`demo roosted ${tone}`}>
      <Roost level={tone} />
      <span className="demo-top"><Pic src={t.image} name={t.name} /><span className="who-t"><b>{t.name}</b><small className="num">{price(t.price)} <span className={`tone ${toneOf(day)}`}>{day ? change(day) : ""}</span></small></span></span>
      {pool ? <Curve pool={pool} frame={demo.frame} /> : <div className="demochart" />}
      <span className="demo-duel">
        <span><small>The price says</small><b className="num">$1,000</b></span>
        <ArrowRightIcon size={20} weight="bold" aria-hidden />
        <span className="real"><small>You&apos;d really get</small><b className="num tone">{paid}</b></span>
      </span>
      <span className="demo-say"><b className="tone">{t.verdict.lead}.</b> {sentence(t.verdict.sentence)}</span>
    </Link>
  );
}

export function HeroDemo() {
  const [i, setI] = useState(0);
  return (
    <div className="hero-demo">
      <div className="seg" role="group" aria-label="Example token">
        {TOKENS.map((t, n) => <button key={t.address} aria-pressed={n === i} onClick={() => setI(n)}>{t.label}</button>)}
      </div>
      <Card key={i} demo={TOKENS[i]} />
      <Source what="Price data by" />
    </div>
  );
}
