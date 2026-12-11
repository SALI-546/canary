"use client";
import { SealCheckIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import type { Proof } from "@/lib/types";

const exact = (n: number) => (n < 0.0001 ? "under $0.0001" : `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: n < 1 ? 4 : 2 })}`);
const WHY = {
  "no-wallet": "We look for a recent trader who still holds the token, and found none. So there was no wallet to run the sale from.",
  "no-route": "There was no buyer to sell to, so there was nothing to run.",
  unavailable: "We couldn't get a sale to run right now. Try again in a minute.",
  inconclusive: "The test sale didn't go through from the wallets we tried. That can be the wallet rather than the token, so we don't count it.",
};

/** On-demand proof: let Solana itself run the sale in simulation. */
export function Prove({ address, usd }: { address: string; usd: number }) {
  const [state, setState] = useState<{ proof?: Proof; error?: string; busy?: boolean }>({});
  const run = async () => {
    setState({ busy: true });
    try {
      const r = await fetch(`/api/prove/${address}?usd=${usd}`);
      const body = await r.json();
      setState(r.ok ? { proof: body } : { error: body.error });
    } catch { setState({ error: "Can't reach Canary. Check your connection." }); }
  };
  const p = state.proof;
  return (
    <div className="prove" aria-live="polite">
      {p?.status === "ok" ? (
        <>
          <p><SealCheckIcon size={20} weight="fill" aria-hidden /><span><b>Solana ran this sale.</b> In simulation, from the public address of a wallet that owns the token. Nothing moved.{p.listed < usd * 0.98 && ` The wallet we found holds less than ${exact(usd)} of it, so the sale is smaller than you asked.`}</span></p>
          <dl className="rows">
            <div><dt>Listed value sold</dt><dd className="num">{exact(p.listed)}</dd></div>
            <div><dt>Quote promised</dt><dd className="num">{exact(p.quoted)}</dd></div>
            <div><dt>Cash that arrived</dt><dd className="num">{exact(p.executed)}</dd></div>
            <div><dt>Solana block</dt><dd className="num"><a className="link" href={`https://solscan.io/block/${p.slot}`} target="_blank" rel="noreferrer">{p.slot.toLocaleString("en-US")}</a></dd></div>
            <div><dt>Wallet used</dt><dd className="num"><a className="link" href={`https://solscan.io/account/${p.wallet}`} target="_blank" rel="noreferrer">{p.wallet.slice(0, 4)}…{p.wallet.slice(-4)}</a></dd></div>
          </dl>
        </>
      ) : (
        <>
          <button className="btn" onClick={run} disabled={state.busy}><SealCheckIcon size={19} weight="fill" aria-hidden />{state.busy ? "Running on Solana…" : "Prove it on Solana"}</button>
          <p className="mute">{p ? WHY[p.status as keyof typeof WHY] : state.error ?? "Solana runs the sale without sending it. Nothing is signed or sold."}</p>
        </>
      )}
    </div>
  );
}
