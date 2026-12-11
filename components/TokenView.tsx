"use client";
import Link from "next/link";
import { ArrowSquareOutIcon, CheckCircleIcon, CheckIcon, CopyIcon, GlobeIcon, QuestionIcon, ScalesIcon, TelegramLogoIcon, WarningIcon, XCircleIcon, XLogoIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { checks, type Check } from "@/lib/checks";
import { change, price, toneOf, usd } from "@/lib/format";
import { REPO } from "@/lib/site";
import type { Detail } from "@/lib/types";
import { ago, birth, usePoll } from "@/lib/usePoll";
import { Chart } from "./Chart";
import { Pic } from "./Pic";
import { Roost } from "./Roost";
import { Ladder, SellBox } from "./SellBox";
import { COINGECKO } from "./Source";
import { Star } from "./Star";
import { Problem } from "./States";
import { Chip, sentence } from "./Verdict";

const MARK = { green: CheckCircleIcon, amber: WarningIcon, red: XCircleIcon, none: QuestionIcon };
const LINK = { Website: GlobeIcon, X: XLogoIcon, Telegram: TelegramLogoIcon } as Record<string, typeof GlobeIcon>;

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* blocked: the address is selectable below */ } };
  return <button className="icon-btn" onClick={copy} aria-label={done ? "Copied" : "Copy address"} title="Copy address">{done ? <CheckIcon size={18} weight="bold" aria-hidden /> : <CopyIcon size={18} aria-hidden />}</button>;
}

function CheckRow({ c }: { c: Check }) {
  const I = MARK[c.tone];
  return <div className={c.tone}><dt><I size={18} weight="fill" aria-hidden />{c.q}</dt><dd className="num">{c.a}</dd></div>;
}

function Split({ left, right, l, r }: { left: string; right: string; l: number; r: number }) {
  return (
    <div className="split2">
      <p><span>{left} <b className="num">{l.toLocaleString("en-US")}</b></span><span>{right} <b className="num">{r.toLocaleString("en-US")}</b></span></p>
      <div className="meter" aria-hidden="true"><i className="green" style={{ flexGrow: l || 0.01 }} /><i className="red" style={{ flexGrow: r || 0.01 }} /></div>
    </div>
  );
}

export function TokenView({ address }: { address: string }) {
  const { data: t, error, now, retry } = usePoll<Detail>(`/api/token/${address}`, 20_000);
  if (!t) return error ? <Problem text={error} retry={retry} wallet={address} /> : <div className="tv-wait" role="status" aria-label="Checking this token"><div className="skel" style={{ height: 60 }} /><div className="skel" style={{ height: 190 }} /><div className="skel" style={{ height: 420 }} /></div>;

  const { verdict: v, signals: s } = t;
  const share = `https://x.com/intent/post?text=${encodeURIComponent(`${t.name}. ${v.lead}: ${v.sentence}`)}&url=${encodeURIComponent(location.href)}`;
  const list = checks(s, v), day = t.changes[3] ?? null;
  return (
    <>
      <header className="thead">
        <Pic src={t.image} name={t.name} />
        <div className="thead-n"><h2>{t.name}</h2><p>{t.symbol}{t.createdAt && ` · ${birth(t.createdAt, now, s.listed || s.verified)}`}</p></div>
        <div className="thead-p"><b className="num">{price(t.price)}</b>{day !== null && <span className={`num tone ${toneOf(day)}`}>{change(day)} <span className="mute">24h</span></span>}</div>
        <div className="thead-a">
          <Star address={address} name={t.name} />
          <Copy text={address} />
          <Link className="icon-btn" href={`/compare?a=${address}`} aria-label="Compare with another token" title="Compare"><ScalesIcon size={18} aria-hidden /></Link>
          <a className="icon-btn" href={`https://solscan.io/token/${address}`} target="_blank" rel="noreferrer" aria-label="See on Solscan" title="See on Solscan"><ArrowSquareOutIcon size={18} aria-hidden /></a>
          {t.links.map((l) => { const I = LINK[l.label]; return <a className="icon-btn" key={l.label} href={l.href} target="_blank" rel="noreferrer nofollow" aria-label={l.label} title={l.label}><I size={18} aria-hidden /></a>; })}
        </div>
      </header>

      <article className={`verdict roosted ${v.level}`}>
        <Roost level={v.level} />
        <Chip verdict={v} />
        <h1>{sentence(v.sentence)}</h1>
        <p>Checked with <a className="link" href={COINGECKO} target="_blank" rel="noreferrer">CoinGecko</a> data. Not financial advice. <a className="link" href={share} target="_blank" rel="noreferrer">Share this verdict</a></p>
      </article>
      {error && <p className="err" role="status">{error} Showing the last update.</p>}

      <div className="tv">
        <div className="tv-main">
          {t.pool ? <Chart pool={t.pool} ageMin={s.ageMin} /> : <div className="panel mute">{s.liquidity === null ? "No trading pool to chart yet." : `Other tokens are priced in ${t.symbol}, so it has no chart of its own.`}</div>}
          <div className="tv-pair">
          <section className="panel">
            <h2>Safety check</h2>
            <dl className="rows marks">{list.map((c) => <CheckRow key={c.q} c={c} />)}</dl>
          </section>
          <section className="panel">
            <h2>Market, last 24 hours</h2>
            {t.changes.some((c) => c !== null) && <div className="four num">
              {["5m", "1h", "6h", "24h"].map((w, i) => <div key={w} className={toneOf(t.changes[i])}><small>{w}</small><span className="tone">{change(t.changes[i])}</span></div>)}
            </div>}
            {t.day && <><Split left="Buys" right="Sells" l={t.day.buys} r={t.day.sells} /><Split left="Buyers" right="Sellers" l={t.day.buyers} r={t.day.sellers} /></>}
            <dl className="rows">
              <div><dt>Volume</dt><dd className="num">{t.volume24 === null ? "n/a" : usd(t.volume24)}</dd></div>
              <div><dt>Value on paper</dt><dd className="num">{t.fdv === null ? "n/a" : usd(t.fdv)}</dd></div>
              <div><dt>Holders</dt><dd className="num">{s.holders?.toLocaleString("en-US") ?? "n/a"}</dd></div>
              {(t.graduated || s.onCurve) && <div><dt>Launchpad</dt><dd className="num">{t.graduated ? "Graduated to an open pool" : t.graduation === null ? "Still on the launchpad" : `${Math.round(Math.min(100, Math.max(0, t.graduation)))}% of the way out`}</dd></div>}
            </dl>
          </section>
          </div>
          {t.pool && <section className="panel tv-trades">
            <h2>Latest trades</h2>
            {!t.trades ? <p className="mute">We couldn&apos;t load the trades right now.</p> : t.trades.length === 0 ? <p className="mute">No trades in the last 24 hours.</p> : (
              <div className="scroll" tabIndex={0} role="region" aria-label="Latest trades"><table className="trades num">
                <thead><tr><th scope="col">Type</th><th scope="col">Value</th><th scope="col">Time</th><th scope="col">Wallet</th></tr></thead>
                <tbody>{t.trades.map((x) => (
                  <tr key={x.id}>
                    <td className={x.kind === "buy" ? "green tone" : "red tone"}>{x.kind === "buy" ? "Buy" : "Sell"}</td>
                    <td>{x.usd < 1 ? "<$1" : usd(x.usd)}</td>
                    <td className="mute">{ago(x.at, now)} ago</td>
                    <td><a className="link" href={`https://solscan.io/tx/${encodeURIComponent(x.tx)}`} target="_blank" rel="noreferrer">{x.wallet.slice(0, 4)}…{x.wallet.slice(-4)}</a></td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </section>}
        </div>

        <div className="tv-side">
          <div className="tv-sell"><SellBox token={t} red={v.level === "red"} /></div>
          {v.reasons.length > 0 && (
            <section className="panel tv-why">
              <h2>What worries us</h2>
              <ul className={`reasons ${v.level === "green" ? "amber" : v.level}`}>{v.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            </section>
          )}
          <div className="tv-ladder"><Ladder address={address} /></div>
          {v.unknown.length > 0 && (
            <section className="panel">
              <h2>What we can&apos;t see</h2>
              <ul className="reasons none">{v.unknown.map((r) => <li key={r}>{r}</li>)}</ul>
            </section>
          )}
          {t.split && (s.top10 ?? 0) <= 100 && (
            <section className="panel">
              <h2>Who holds it</h2>
              <div className="meter tall" aria-hidden="true">
                {t.split.map((x, i) => <i key={i} style={{ flexGrow: x || 0.01, background: `color-mix(in srgb, var(--canary) ${[100, 65, 38, 16][i]}%, var(--raise))` }} />)}
              </div>
              <dl className="rows">{["Wallets 1 to 10", "Wallets 11 to 20", "Wallets 21 to 40", "Everyone else"].map((k, i) => <div key={k}><dt><i className="key" style={{ background: `color-mix(in srgb, var(--canary) ${[100, 65, 38, 16][i]}%, var(--raise))` }} />{k}</dt><dd className="num">{Math.max(0, t.split![i]).toFixed(1)}%</dd></div>)}</dl>
            </section>
          )}
          <section className="panel"><h2>Token address</h2><p className="addr num">{address}</p>
            <p className="fine">Think the bird got this one wrong? <a className="link" href={`${REPO}/issues/new?title=${encodeURIComponent(`Wrong verdict: ${t.name} (${address})`)}`} target="_blank" rel="noreferrer">Tell us</a>.</p></section>
        </div>
      </div>
    </>
  );
}
