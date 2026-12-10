import Link from "next/link";
import type { Token } from "@/lib/types";
import type { Level } from "@/lib/verdict";
import { Roost } from "./Roost";

export const BIRDS: Record<Level, string> = { green: "clean", amber: "unproven", red: "dangerous" };
const LEVELS: Level[] = ["green", "amber", "red"];

/** Three cards, each with its bird on the edge. They filter the list below, or link to it. */
export function BirdCards({ tokens, on, pick }: { tokens: Token[] | null; on?: Level | null; pick?: (l: Level | null) => void }) {
  return LEVELS.map((l) => {
    const n = tokens?.filter((t) => t.verdict.level === l).length;
    const inside = <><Roost level={l} /><b className="num">{n ?? "–"}</b><span>{BIRDS[l]}</span>
      <i className="meterline" aria-hidden="true"><i style={{ width: `${tokens?.length ? (n! / tokens.length) * 100 : 0}%` }} /></i></>;
    return pick
      ? <button key={l} className={`bcard ${l}`} aria-pressed={on === l} onClick={() => pick(on === l ? null : l)}>{inside}</button>
      : <Link key={l} className={`bcard ${l}`} href={`/explore/new?show=${l}`}>{inside}</Link>;
  });
}
