import { BadInput, handle } from "@/lib/api";
import { feed } from "@/lib/coingecko";
import { VIEWS, type View } from "@/lib/types";

export const GET = (req: Request) =>
  handle(req, { maxAge: 30, cost: 2, fail: "The live feed is unavailable right now." }, async () => {
    const mode = new URL(req.url).searchParams.get("mode") as View;
    if (!VIEWS.includes(mode)) throw new BadInput("Unknown list.");
    return feed(mode);
  });
