import { BadInput, handle } from "@/lib/api";
import { prove } from "@/lib/prove";
import { ADDRESS, MAX_TEST } from "@/lib/types";

export const maxDuration = 30;

export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const usd = Number(new URL(req.url).searchParams.get("usd"));
  return handle(req, { cost: 10, fail: "Solana didn't answer. Try again in a moment." }, async () => {
    if (!ADDRESS.test(address) || !Number.isInteger(usd) || usd < 1 || usd > MAX_TEST) throw new BadInput("Pick an amount from $1 to $1,000,000.");
    return prove(address, usd);
  });
}
