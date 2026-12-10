import { BadInput, handle } from "@/lib/api";
import { ladder } from "@/lib/coingecko";
import { ADDRESS } from "@/lib/types";

export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  return handle(req, { maxAge: 60, cost: 4, fail: "Couldn't run the sell test right now." }, async () => {
    if (!ADDRESS.test(address)) throw new BadInput("That isn't a Solana address.");
    return ladder(address);
  });
}
