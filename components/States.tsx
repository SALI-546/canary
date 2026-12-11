import Link from "next/link";
import { Bird } from "./Bird";

export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="panel flush skels" role="status" aria-label="Checking tokens">
      {Array.from({ length: rows }, (_, i) => <div key={i} style={{ animationDelay: `${i * 70}ms` }}><i /><span /><span /><span /></div>)}
    </div>
  );
}

/** Something we couldn't load. `wallet` is the address that was looked up as a token: people often paste their own. */
export function Problem({ text, retry, wallet }: { text: string; retry: () => void; wallet?: string }) {
  const strange = /doesn't know/.test(text), unknown = strange || /isn't a Solana/.test(text);
  return (
    <div className="note wide" role="alert">
      <div className="note-bird"><Bird level="amber" /></div>
      <div>
        <h2>{unknown ? "The bird can't find that one" : "The bird came back empty"}</h2>
        <p>{text}{strange && wallet &&" If it's a wallet address, check it as a wallet. If you only know the name, search for it."}</p>
        <p className="row">
          <button className="btn quiet" onClick={retry}>Try again</button>
          {strange && wallet && <Link className="btn quiet" href={`/wallet?a=${wallet}`}>Check it as a wallet</Link>}
          {unknown && wallet && <Link className="btn quiet" href="/search">Search by name</Link>}
        </p>
      </div>
    </div>
  );
}
