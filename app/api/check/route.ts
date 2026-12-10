import { BadInput, handle } from "@/lib/api";
import { check } from "@/lib/coingecko";
import { ADDRESS } from "@/lib/types";

export const GET = (req: Request) =>
  handle(req, { maxAge: 30, cost: 5, fail: "Couldn't check these tokens right now." }, async () => {
    const list = [...new Set((new URL(req.url).searchParams.get("a") ?? "").split(",").filter(Boolean))];
    if (list.length > 24 || !list.every((a) => ADDRESS.test(a))) throw new BadInput("Invalid token list.");
    return check(list);
  });
