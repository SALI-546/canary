import type { Level } from "@/lib/verdict";
import { Bird } from "./Bird";

/** The bird, sitting on the top edge of the card that contains it. Red hangs from that edge instead. */
export function Roost({ level }: { level: Level }) {
  return <div className={`roost ${level === "red" ? "hang" : ""}`}><Bird key={level} level={level} perch={false} /></div>;
}
