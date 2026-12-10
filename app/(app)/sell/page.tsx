import { SellTest } from "@/components/SellTest";
import { ADDRESS } from "@/lib/types";

export const metadata = { title: "Sell test", description: "See what any Solana token would really sell for right now." };
const EXAMPLE = "9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump"; // Fartcoin

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const asked = typeof token === "string" && ADDRESS.test(token) ? token : "";
  return <SellTest start={asked || EXAMPLE} example={!asked} />;
}
