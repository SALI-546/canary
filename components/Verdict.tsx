import { CheckCircleIcon, XCircleIcon, WarningIcon } from "@phosphor-icons/react/ssr";
import type { Level, Verdict } from "@/lib/verdict";

const ICON = { green: CheckCircleIcon, amber: WarningIcon, red: XCircleIcon } satisfies Record<Level, unknown>;

export function LevelIcon({ level, size = 16 }: { level: Level; size?: number }) {
  const I = ICON[level];
  return <I size={size} weight="fill" aria-hidden />;
}

export function Chip({ verdict }: { verdict: Pick<Verdict, "level" | "lead"> }) {
  return <span className={`chip ${verdict.level}`}><LevelIcon level={verdict.level} />{verdict.lead}</span>;
}

export const sentence = (s: string) => s[0].toUpperCase() + s.slice(1);
