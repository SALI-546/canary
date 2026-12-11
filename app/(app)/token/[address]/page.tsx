import type { Metadata } from "next";
import { headers } from "next/headers";
import { TokenView } from "@/components/TokenView";
import { allowed } from "@/lib/api";
import { detail } from "@/lib/coingecko";
import { ADDRESS } from "@/lib/types";

type Props = { params: Promise<{ address: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { address } = await params;
  const t = ADDRESS.test(address) && allowed(await headers(), 1) ? await detail(address).catch(() => null) : null;
  // Millions of tokens, most of them worthless within the hour: not pages a search engine should keep.
  const robots = { index: false, follow: false };
  return t ? { title: `${t.name}: ${t.verdict.lead}`, description: t.verdict.sentence[0].toUpperCase() + t.verdict.sentence.slice(1), robots } : { title: "Check a token", robots };
}

export default async function Page({ params }: Props) {
  const { address } = await params;
  return <TokenView key={address} address={address} />;
}
