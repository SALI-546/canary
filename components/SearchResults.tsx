"use client";
import Link from "next/link";
import { SealCheckIcon, WarningIcon } from "@phosphor-icons/react/ssr";
import { usd } from "@/lib/format";
import { WSOL, type SearchReport } from "@/lib/types";
import { usePoll } from "@/lib/usePoll";
import { Pic } from "./Pic";
import { ListSkeleton, Problem } from "./States";
import { inPool, TokenTable } from "./TokenTable";
import { Chip, sentence } from "./Verdict";

export function SearchResults({ q }: { q: string }) {
  const { data, error, now, retry } = usePoll<SearchReport>(`/api/search?q=${encodeURIComponent(q)}`, 120_000);
  if (error && !data) return <Problem text={error} retry={retry} />;
  if (!data) return <ListSkeleton />;
  const { original: o, elsewhere, others } = data;
  if (!o && !others.length) return <div className="note"><p>No Solana token matches “{q}”. Try pasting its address.</p></div>;
  const n = others.length, red = others.filter((t) => t.verdict.level === "red"), claimed = red.reduce((s, t) => s + (inPool(t) ?? 0), 0);
  return (
    <>
      {o && (
        <Link className="origin panel" href={`/token/${o.address}`}>
          <Pic src={o.image} name={o.name} />
          <div><span className="seal"><SealCheckIcon size={19} weight="fill" aria-hidden />The original, according to CoinGecko</span><h2>{o.name}</h2><p className="addr num">{o.address}</p></div>
          <Chip verdict={o.verdict} />
          <p>{sentence(o.verdict.sentence)}</p>
        </Link>
      )}
      {o?.address === WSOL && <p className="callout calm"><SealCheckIcon size={22} weight="fill" aria-hidden /><span><b>SOL is Solana&apos;s own coin.</b> Inside trading pools it travels as Wrapped SOL, worth exactly one SOL. Anything else below only borrows the name.</span></p>}
      {!o && elsewhere && <p className="callout"><WarningIcon size={22} weight="fill" aria-hidden /><span><b>The {elsewhere} listed on CoinGecko isn&apos;t on Solana.</b> Every token below only uses a similar name.</span></p>}
      {!o && !elsewhere && n > 1 && <p className="callout"><WarningIcon size={22} weight="fill" aria-hidden /><span><b>We can&apos;t tell which one is the original.</b> Anyone can pick this name, so check the address with the project itself.</span></p>}
      {n > 0 && (
        <>
          {(o || elsewhere) && <div className="copies"><h2>{n} other{n > 1 ? "s" : ""} with a similar name</h2>
            {red.length > 1 && <p>{red.length === n ? "All of them are" : `${red.length} of them are`} dangerous{claimed > 1e6 ? `, and together they claim to hold ${usd(claimed)}.` : "."}</p>}</div>}
          <TokenTable tokens={others} now={now} caption={`Tokens matching ${q}`} />
        </>
      )}
    </>
  );
}
