import { BadInput, handle } from "@/lib/api";
import { detail } from "@/lib/coingecko";
import { ADDRESS } from "@/lib/types";

export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  return handle(req, { maxAge: 15, cost: 4, fail: "Couldn't check this token right now." }, async () => {
    if (!ADDRESS.test(address)) throw new BadInput("That isn't a Solana token address.");
    return detail(address);
  });
}
