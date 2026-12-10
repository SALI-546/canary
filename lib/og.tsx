import { ImageResponse } from "next/og";
import { birdImage } from "./bird";
import type { Level } from "./verdict";

export const OG_SIZE = { width: 1200, height: 630 };
const TONE: Record<Level, string> = { red: "#ff5f70", amber: "#ff9e45", green: "#37d996" };

async function font(weight: 500 | 700) {
  const { readFile } = await import("node:fs/promises"), { join } = await import("node:path");
  return { name: "Figtree", weight, data: await readFile(join(process.cwd(), `assets/figtree-${weight}.ttf`)) };
}

/** The card people see when a link is shared. */
export async function shareCard({ level, top, lead, text }: { level: Level; top: string; lead?: string; text: string }) {
  const tone = lead ? TONE[level] : "#ffd23f";
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "58px 64px 50px", background: `radial-gradient(circle at 85% 20%, ${tone}40, transparent 55%), #0b0a10`, color: "#f6f3fc", fontFamily: "Figtree", borderBottom: `14px solid ${tone}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34, fontWeight: 700 }}><span>{top}</span><span style={{ color: "#ffd23f" }}>Canary</span></div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 740 }}>
          {lead && <span style={{ color: tone, fontSize: 46, fontWeight: 700, marginBottom: 10 }}>{lead}</span>}
          <span style={{ fontSize: lead ? 54 : 82, lineHeight: 1.08, letterSpacing: -2.5, fontWeight: 700 }}>{text}</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={birdImage(level)} width={330} height={330} alt="" />
      </div>
      <div style={{ display: "flex", fontSize: 27, fontWeight: 500, color: "#a099b3" }}>Data by CoinGecko API. Not financial advice.</div>
    </div>, { ...OG_SIZE, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" }, fonts: await Promise.all([font(500), font(700)]) });
}
