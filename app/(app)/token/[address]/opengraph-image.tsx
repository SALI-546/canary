import { headers } from "next/headers";
import { allowed } from "@/lib/api";
import { detail } from "@/lib/coingecko";
import { OG_SIZE, shareCard } from "@/lib/og";
import { ADDRESS } from "@/lib/types";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Canary's verdict on this token";

/** The picture shown when someone shares a verdict on X, Discord or Telegram. */
export default async function Image({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const t = ADDRESS.test(address) && allowed(await headers(), 2) ? await detail(address).catch(() => null) : null;
  if (!t) return shareCard({ level: "green", top: "Check any Solana token", text: "Your token says $1,000. What would you really get?" });
  const { level, lead, sentence } = t.verdict;
  return shareCard({ level, top: t.name.slice(0, 34), lead, text: sentence[0].toUpperCase() + sentence.slice(1) });
}
