import { birdMarkup } from "@/lib/bird";
import type { Level } from "@/lib/verdict";

/** App icon: the bird's silhouette on its own colour. */
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#ffd23f" />
      <path d="M16.2 8.6c-4 0-6.7 2.9-6.6 6.6L5.4 17l4.5 1.6c.4 6.6 4.5 11.6 11.2 11.6 2.6 0 4.9-.8 6.7-2.2l5.9 1.6-3.6-5c.6-1.2.9-2.5.9-4 0-3.7-2.4-5.5-5-6.8-2-1-3-2.2-4-3.6-1.2-1.6-3.2-2.6-5.8-2.6z" fill="#1a1400" />
      <circle cx="15.4" cy="14.4" r="1.6" fill="#ffd23f" />
    </svg>
  );
}

/**
 * The verdict, as a bird. Green sings, amber shivers, red has lost its grip and hangs from the perch.
 * The perch sits at y=152 of 200, or y=44 for red. `perch={false}` lets another element's edge be the perch.
 */
export function Bird({ level, perch = true }: { level: Level; perch?: boolean }) {
  const red = level === "red";
  return (
    <svg className={`bird s-${level}`} viewBox="0 0 200 200" aria-hidden="true">
      {perch && <path d={`M8 ${red ? 44 : 152}H192`} stroke="#4a4459" strokeWidth="6" strokeLinecap="round" />}
      <g transform={red ? "translate(0 -108)" : undefined}>
        {/* Our own fixed drawing, never user input. */}
        <g className="body" dangerouslySetInnerHTML={{ __html: birdMarkup(level) }} />
      </g>
      {level === "green" && <g className="notes" fill="none" stroke="var(--green)" strokeWidth="3.5" strokeLinecap="round"><path d="M6 34V18l10-3v15" /><circle cx="3.5" cy="34" r="2.5" /><circle cx="13.5" cy="30" r="2.5" /></g>}
    </svg>
  );
}
