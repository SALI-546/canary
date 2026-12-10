import { BadInput, handle } from "@/lib/api";
import { ADDRESS } from "@/lib/types";
import { walletReport } from "@/lib/wallet";

export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  return handle(req, { cost: 10, fail: "Couldn't read this wallet right now. Try again in a minute." }, async () => {
    if (!ADDRESS.test(address)) throw new BadInput("That isn't a Solana wallet address.");
    return walletReport(address);
  });
}
