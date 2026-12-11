"use client";
import { ArrowDownIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useState } from "react";
import { cash } from "@/lib/format";
import { MAX_TEST, TEST_SIZES, USDC, type ExitResult } from "@/lib/types";
import { usePoll } from "@/lib/usePoll";
import type { Level } from "@/lib/verdict";
import { Pic } from "./Pic";
import { Prove } from "./Prove";

export type Asset = { address: string; name: string; symbol: string; image: string | null; price: number | null };

export const paidTone = (usd: number, x: ExitResult | null): Level | "none" =>
  !x || x.status === "unavailable" || x.status === "too-big" ? "none" : x.status === "no-route" ? "red" : x.cash! / usd < 0.5 ? "red" : x.cash! / usd < 0.9 ? "amber" : "green";

function say(usd: number, x: ExitResult, red: boolean): string {
  if (x.status === "no-route") return "No buyer came up. The price is there, but nobody will pay it.";
  if (x.status === "too-big") return "That's more than a quarter of every coin that exists. Try a smaller amount.";
  if (x.status === "unavailable") return "We couldn't get a live quote for this one right now.";
  const lost = usd - x.cash!;
  if (lost < usd * 0.02) return red ? "It would sell right now. That can change in seconds, so read the warning first." : "That's close to the listed price. There's real money behind it.";
  if (x.cash! < usd * 0.01) return "Almost all of it would be gone, just by selling.";
  return `You'd lose ${cash(lost)}, or ${Math.round((lost / usd) * 100)}%, just by selling.`;
}

const amount = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n.toLocaleString("en-US", { maximumFractionDigits: n < 10 ? 4 : 0 }));

/** Laid out like a swap box, because that's what people know. It only asks for a price: nothing is sold. */
export function SellBox({ token, red = false }: { token: Asset; red?: boolean }) {
  const [text, setText] = useState("1,000");
  const [usd, setUsd] = useState(1000);
  const typed = Number(text.replace(/\D/g, ""));
  useEffect(() => {
    if (!typed || typed === usd) return;
    const t = setTimeout(() => setUsd(Math.min(typed, MAX_TEST)), 450);
    return () => clearTimeout(t);
  }, [typed, usd]);
  const { data, error } = usePoll<ExitResult>(`/api/exit/${token.address}?usd=${usd}`, 60_000);
  const x = typed && Math.min(typed, MAX_TEST) !== usd ? null : data;
  const tone = paidTone(usd, x);
  const paid = !x ? null : x.status === "ok" ? cash(x.cash!) : x.status === "no-route" ? "No buyer" : "n/a";
  const set = (n: number) => { setText(n.toLocaleString("en-US")); setUsd(n); };

  return (
    <section className={`sellbox panel ${tone}`} aria-label="Sell test">
      <div className="bar"><h2>Try selling it</h2><span className="livepill"><i className="live" aria-hidden="true" />Live quote</span></div>
      <div className="sb">
        <div className="sb-in">
          <label htmlFor={`usd-${token.address}`}>The price says</label>
          <div className="sb-row">
            <span className="sb-money num">$<input id={`usd-${token.address}`} inputMode="numeric" value={text} maxLength={9} autoComplete="off" style={{ width: `${Math.max(2, text.length)}ch` }}
              onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, "")); setText(n ? Math.min(n, MAX_TEST).toLocaleString("en-US") : ""); }} /></span>
            <span className="sb-coin"><Pic src={token.image} name={token.name} />{token.symbol}</span>
          </div>
          <div className="sb-foot"><span className="mute num">{token.price && typed ? `${amount(typed / token.price)} ${token.symbol}` : ""}</span>
            <span className="sb-sizes">{TEST_SIZES.map((n) => <button key={n} aria-pressed={typed === n} onClick={() => set(n)}>${n >= 1000 ? `${n / 1000}k` : n}</button>)}</span></div>
        </div>
        <span className="sb-arrow" aria-hidden="true"><ArrowDownIcon size={18} weight="bold" /></span>
        <div className="sb-out" aria-live="polite">
          <span>You&apos;d really get</span>
          <div className="sb-row"><b className={`sb-money num tone ${paid ? "" : "wait"}`}>{paid ?? (error ? "n/a" : "$…")}</b>{x?.status === "ok" && <span className="sb-coin usdc">USDC</span>}</div>
          <p>{x ? say(usd, x, red) : error || "Asking Solana's exchanges…"}</p>
        </div>
      </div>
      {token.address !== USDC && <Prove key={token.address + usd} address={token.address} usd={usd} />}
    </section>
  );
}

/** The same sale at four sizes. The bigger it is, the more a small pool gives way. */
export function Ladder({ address }: { address: string }) {
  const { data, error } = usePoll<ExitResult[]>(`/api/ladder/${address}`, 120_000);
  return (
    <section className="panel" aria-label="Sale at different sizes">
      <h2>The more you sell, the less you get</h2>
      {!data ? <p className="mute">{error || "Asking for four prices…"}</p> : (
        <dl className="ladder">{data.map((x) => {
          const kept = x.status === "ok" ? Math.min(1, x.cash! / x.usd) : 0;
          return (
            <div key={x.usd} className={paidTone(x.usd, x)}>
              <dt className="num">${x.usd.toLocaleString("en-US")}</dt>
              <dd><i className="lbar" aria-hidden="true"><i style={{ width: `${Math.max(kept * 100, x.status === "ok" ? 1.5 : 0)}%` }} /></i>
                <b className="num tone">{x.status === "ok" ? cash(x.cash!) : x.status === "no-route" ? "No buyer" : x.status === "too-big" ? "Too big" : "n/a"}</b></dd>
            </div>
          );
        })}</dl>
      )}
    </section>
  );
}
