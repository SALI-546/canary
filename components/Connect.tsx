"use client";
import { LockSimpleIcon, SignOutIcon, WalletIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ADDRESS } from "@/lib/types";
import { setAccount, useAccount } from "@/lib/useAccount";
import { connect, findWallets, type StdWallet } from "@/lib/wallets";

/** A little colour of its own for each address, so people recognise theirs. */
function Face({ address }: { address: string }) {
  const hue = [...address].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return <i className="face" style={{ background: `linear-gradient(135deg, hsl(${hue} 85% 65%), hsl(${(hue + 70) % 360} 80% 50%))` }} aria-hidden="true" />;
}

/** Header button and window: connect, see or disconnect a wallet. Reading the address is all it can do. */
export function Connect() {
  const account = useAccount(), router = useRouter();
  const box = useRef<HTMLDialogElement>(null);
  const [wallets, setWallets] = useState<StdWallet[]>([]);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const open = () => {
    setError(""); setBusy(""); setValue("");
    setWallets(findWallets());
    const here = encodeURIComponent(location.href), from = encodeURIComponent(location.origin);
    setPhone(/Android|iPhone|iPad/i.test(navigator.userAgent) ? `https://phantom.app/ul/browse/${here}?ref=${from}` : "");
    box.current?.showModal();
  };
  useEffect(() => {
    window.addEventListener("canary:connect", open);
    return () => window.removeEventListener("canary:connect", open);
  }, []);

  const save = (a: string) => { setAccount(a); box.current?.close(); router.push("/wallet"); };
  const pick = async (w: StdWallet) => {
    setError(""); setBusy(w.name);
    try {
      const a = await connect(w);
      if (a) save(a); else setError("That wallet has no Solana address.");
    } catch { setError("The wallet didn't connect. Try again, or paste an address below."); }
    setBusy("");
  };

  return (
    <>
      <button className="btn tint connect" onClick={open}>{account ? <><Face address={account} /><span className="num">{account.slice(0, 4)}…{account.slice(-4)}</span></> : <><WalletIcon size={19} weight="fill" aria-hidden />Connect</>}</button>
      <dialog ref={box} className="dialog" aria-labelledby="connect-title" onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
        <div>
          <div className="bar"><h2 id="connect-title">{account ? "Your wallet" : "Connect your wallet"}</h2><button className="icon-btn" onClick={() => box.current?.close()} aria-label="Close"><XIcon size={20} aria-hidden /></button></div>
          {account ? (
            <>
              <p className="addr num">{account}</p>
              <div className="stack">
                <button className="btn" onClick={() => { box.current?.close(); router.push("/wallet"); }}><WalletIcon size={19} weight="fill" aria-hidden />See what it&apos;s worth</button>
                <button className="btn quiet" onClick={() => { setAccount(""); box.current?.close(); }}><SignOutIcon size={19} aria-hidden />Disconnect</button>
              </div>
            </>
          ) : (
            <>
              <p className="mute">Canary reads your public address to show what your tokens would really sell for. It can&apos;t move anything and never asks you to sign.</p>
              <div className="stack">
                {wallets.map((w) => (
                  <button key={w.name} className="btn quiet pick" onClick={() => pick(w)} disabled={!!busy}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {w.icon?.startsWith("data:image/") && <img src={w.icon} alt="" width={24} height={24} />}
                    {busy === w.name ? `Waiting for ${w.name}…` : w.name}
                  </button>
                ))}
                {!wallets.length && (phone
                  ? <a className="btn quiet" href={phone}>Open Canary in Phantom</a>
                  : <p>No Solana wallet found in this browser. You can <a className="link" href="https://phantom.com/download" target="_blank" rel="noreferrer">get Phantom</a>, or paste an address below.</p>)}
              </div>
              <form onSubmit={(e) => { e.preventDefault(); const a = value.trim(); if (ADDRESS.test(a)) save(a); else setError("That isn't a Solana wallet address."); }}>
                <label htmlFor="connect-address">Or paste an address</label>
                <div className="field"><input id="connect-address" value={value} onChange={(e) => { setValue(e.target.value); setError(""); }} maxLength={44} autoComplete="off" spellCheck={false} /><button className="btn quiet">Use it</button></div>
              </form>
              <p className="err" role="alert">{error}</p>
              <p className="fine"><LockSimpleIcon size={16} weight="fill" aria-hidden />Kept in this browser only. Canary will never ask for your secret phrase.</p>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
