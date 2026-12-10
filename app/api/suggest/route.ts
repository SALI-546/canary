import { handle } from "@/lib/api";
import { suggest } from "@/lib/coingecko";

export const GET = (req: Request) =>
  handle(req, { maxAge: 120, fail: "Search is unavailable right now." }, async () => {
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
    return q.length < 2 ? [] : suggest(q);
  });
