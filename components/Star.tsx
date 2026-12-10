"use client";
import { StarIcon } from "@phosphor-icons/react/ssr";
import { useWatchlist } from "@/lib/useWatchlist";

export function Star({ address, name }: { address: string; name: string }) {
  const { list, toggle } = useWatchlist(), on = list.includes(address);
  return (
    <button className="star" aria-pressed={on} aria-label={`Watch ${name}`} title={on ? "Remove from watchlist" : "Add to watchlist"} onClick={() => toggle(address)}>
      <StarIcon size={18} weight={on ? "fill" : "regular"} aria-hidden />
    </button>
  );
}
