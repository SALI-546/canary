"use client";
import type { Token } from "@/lib/types";
import { usePoll } from "@/lib/usePoll";
import { useWatchlist } from "@/lib/useWatchlist";
import { Bird } from "./Bird";
import { ListSkeleton, Problem } from "./States";
import { TokenTable } from "./TokenTable";

function Watched({ addresses }: { addresses: string[] }) {
  // Sorted so that starring in a different order reuses the same cached response.
  const { data, error, now, retry } = usePoll<Token[]>(`/api/check?a=${[...addresses].sort().join(",")}`, 60_000);
  if (error && !data) return <Problem text={error} retry={retry} />;
  if (!data) return <ListSkeleton />;
  return <TokenTable tokens={data} now={now} caption="Watched tokens" />;
}

function Ideas() {
  const { data, error, now, retry } = usePoll<Token[]>("/api/feed?mode=trending", 60_000);
  return data ? <TokenTable tokens={data.slice(0, 6)} now={now} caption="Trending tokens" /> : error ? <Problem text={error} retry={retry} /> : <ListSkeleton rows={6} />;
}

export function Watchlist() {
  const { list } = useWatchlist();
  if (list.length) return <Watched addresses={list} />;
  return (
    <>
      <div className="note wide"><div className="note-bird"><Bird level="amber" /></div><div><h2>Nothing to watch yet</h2><p>Tap the star next to any token. Your list stays in this browser.</p></div></div>
      <div className="bar gap"><h2>Trending now</h2></div>
      <Ideas />
    </>
  );
}
