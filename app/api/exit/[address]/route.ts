import { BadInput, handle } from "@/lib/api";
import { exitTest } from "@/lib/coingecko";
import { ADDRESS, MAX_TEST } from "@/lib/types";

export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const usd = Number(new URL(req.url).searchParams.get("usd"));
  return handle(req, { maxAge: 30, cost: 2, fail: "Couldn't run the sell test right now." }, async () => {
    if (!ADDRESS.test(address) || !Number.isInteger(usd) || usd < 1 || usd > MAX_TEST) throw new BadInput("Pick an amount from $1 to $1,000,000.");
    return exitTest(address, usd);
  });
}
