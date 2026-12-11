import { BadInput, handle } from "@/lib/api";
import { search } from "@/lib/coingecko";

export const GET = (req: Request) =>
  handle(req, { maxAge: 60, cost: 5, fail: "Search is unavailable right now." }, async () => {
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
    if (q.length < 2) throw new BadInput("Type at least two characters.");
    if (q.length > 60) throw new BadInput("That's too long to be a token name. Try a shorter one, or paste the address.");
    return search(q);
  });
