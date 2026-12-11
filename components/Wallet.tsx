"use client";
import { useState } from "react";
import { ADDRESS, type Holding, type WalletReport } from "@/lib/types";
import { openConnect, useAccount } from "@/lib/useAccount";
import { usePoll } from "@/lib/usePoll";
import { LockSimpleIcon, WalletIcon } from "@phosphor-icons/react/ssr";
import { cash } from "@/lib/format";
import { Bird } from "./Bird";
import { ListSkeleton, Problem } from "./States";
import { TokenTable } from "./TokenTable";

// A large, widely known exchange wallet, so anyone can see a full report without owning tokens.
const EXAMPLE = "5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9";

function Report({ address, reset, example }: { address: string; reset: () => void; example: () => void }) {
  const { data, error, now, retry } = usePoll<WalletReport>(`/api/wallet/${address}`, 300_000);
  const short = `${address.slice(0, 4)}…${address.slice(-4)}`;
  const top = <div className="ph"><div><h1>Wallet <span className="num">{short}</span></h1><p>What the prices say, and what you could get.</p></div><button className="btn quiet" onClick={reset}>Check another wallet</button></div>;
  if (error && !data) return <>{top}<Problem text={error} retry={retry} /></>;
  if (!data) return <>{top}<ListSkeleton /></>;
  if (!data.holdings.length) return <>{top}<div className="note">
    <p>{data.total ? `None of the ${data.total} tokens here has a market price, so there's nothing to compare.` : "This address holds no tokens right now. Canary looks at tokens, not at SOL itself."}</p>
    {address !== EXAMPLE && <button className="btn" onClick={example}>See an example instead</button>}
  </div></>;
  const lost = (h: Holding) => (h.cash === null || h.value === null ? 0 : h.value - h.cash);
  const rows = [...data.holdings].sort((a, b) => lost(b) - lost(a) || (b.value ?? 0) - (a.value ?? 0));
  // Only count tokens where both numbers are known, so the two totals compare like with like.
  const known = rows.filter((h) => h.cash !== null && h.value !== null);
  if (!known.length) return <>{top}<Problem text="We couldn't get live quotes for these tokens right now." retry={retry} /></>;
  const paper = known.reduce((s, h) => s + h.value!, 0), real = known.reduce((s, h) => s + h.cash!, 0);
  const tone = !paper ? "none" : real / paper < 0.8 ? "red" : real / paper < 0.95 ? "amber" : "green";
  const worst = rows[0];
  return (
    <>
      {top}
      <div className={`worth panel ${tone}`}>
        <div className="duel">
          <p><span>The prices say</span><b className="num">{cash(paper)}</b></p>
          <p><span>You&apos;d really get</span><b className="num tone">{cash(real)}</b></p>
        </div>
        <div className="fill" aria-hidden="true"><i style={{ width: `${paper ? Math.min(100, (real / paper) * 100) : 0}%` }} /></div>
        <p className="mute">{lost(worst) >= 1 && `${worst.token.name} alone accounts for ${cash(lost(worst))} of the difference. `}
          Live quotes for {known.length} of {data.total} tokens, before network fees. Canary tests the {rows.length === 1 ? "one" : rows.length} most valuable and leaves out SOL itself. Nothing is sold.</p>
      </div>
      <TokenTable caption="Tokens in this wallet" tokens={rows.map((h) => h.token)} now={now} held={new Map(rows.map((h) => [h.token.address, h]))} />
    </>
  );
}

/** `start` is an address handed over in the link, for instance when it was first pasted as a token. */
export function Wallet({ start }: { start?: string }) {
  const saved = useAccount();
  // null follows the connected wallet, "" shows the form, anything else is a wallet being looked up.
  const [picked, setPicked] = useState<string | null>(start ?? null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  // Connecting or disconnecting goes back to the connected wallet, unless we're still on the one the link asked for.
  const [was, setWas] = useState(saved);
  if (was !== saved) { setWas(saved); if (!start || picked !== start) setPicked(null); }
  const address = picked ?? saved;
  if (address) return <Report key={address} address={address} reset={() => setPicked("")} example={() => setPicked(EXAMPLE)} />;

  return (
    <div className="gate">
      <div className="gate-bird"><Bird level="green" perch={false} /></div>
      <div className="panel">
        <h1>What is your wallet really worth?</h1>
        <p className="mute">Canary checks your biggest tokens and compares their price with the cash you could get today.</p>
        <button className="btn big" onClick={saved ? () => setPicked(null) : openConnect}><WalletIcon size={20} weight="fill" aria-hidden />{saved ? "Use my wallet" : "Connect wallet"}</button>
        <p className="or"><span>or paste an address</span></p>
        <form className="field" onSubmit={(e) => { e.preventDefault(); const a = value.trim(); if (ADDRESS.test(a)) setPicked(a); else setError("That isn't a Solana wallet address."); }}>
          <label htmlFor="wallet" className="sr">Solana wallet address</label>
          <input id="wallet" value={value} onChange={(e) => { setValue(e.target.value); setError(""); }} placeholder="Solana wallet address"
            maxLength={44} autoComplete="off" spellCheck={false} aria-invalid={!!error} aria-describedby="wallet-error" />
          <button className="btn quiet">Check</button>
        </form>
        <p id="wallet-error" className="err" role="alert">{error}</p>
        <p className="fine">No tokens yet? <button className="link" onClick={() => setPicked(EXAMPLE)}>Look at an example wallet</button></p>
      </div>
      <p className="trust"><LockSimpleIcon size={18} weight="fill" aria-hidden />Read-only. Canary never asks you to sign anything. Never type your secret phrase, here or anywhere else.</p>
    </div>
  );
}
