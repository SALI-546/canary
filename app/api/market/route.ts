import { handle } from "@/lib/api";
import { market } from "@/lib/coingecko";

export const GET = (req: Request) => handle(req, { maxAge: 60, fail: "The market price is unavailable right now." }, market);
