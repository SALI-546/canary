import { BadInput, handle } from "@/lib/api";
import { candles, FRAMES } from "@/lib/coingecko";
import { ADDRESS } from "@/lib/types";

export async function GET(req: Request, { params }: { params: Promise<{ pool: string }> }) {
  const { pool } = await params;
  const frame = new URL(req.url).searchParams.get("frame") ?? "15m";
  return handle(req, { maxAge: 30, fail: "Couldn't load the chart right now." }, async () => {
    if (!ADDRESS.test(pool) || !Object.hasOwn(FRAMES, frame)) throw new BadInput("Unknown chart.");
    return candles(pool, frame);
  });
}
