import { OG_SIZE, shareCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Your token says $1,000. What would you really get?";

export default function Image() {
  return shareCard({ level: "green", top: "Check any Solana token", text: "Your token says $1,000. What would you really get?" });
}
