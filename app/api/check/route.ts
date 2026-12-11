import { BadInput, handle } from "@/lib/api";
import { check } from "@/lib/coingecko";
import { ADDRESS } from "@/lib/types";

export const GET = (req: Request) => {
  const list = [...new Set((new URL(req.url).searchParams.get("a") ?? "").split(",").filter(Boolean))];
  // Each address is a request of its own upstream, so a long list is charged as one.
  return handle(req, { maxAge: 30, cost: Math.min(24, Math.max(2, list.length)), fail: "Couldn't check these tokens right now." }, async () => {
    if (list.length > 24 || !list.every((a) => ADDRESS.test(a))) throw new BadInput("Invalid token list.");
    return check(list);
  });
};
