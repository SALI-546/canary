import { Wallet } from "@/components/Wallet";
import { ADDRESS } from "@/lib/types";

export const metadata = { title: "What is your wallet really worth?" };

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string | string[] }> }) {
  const { a } = await searchParams;
  const start = Array.isArray(a) ? a[0] : a;
  return <Wallet key={start} start={start && ADDRESS.test(start) ? start : undefined} />;
}
