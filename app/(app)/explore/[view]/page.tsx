import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Explore } from "@/components/Explore";
import { VIEWS, type View } from "@/lib/types";

const TITLES: Record<View, string> = { new: "New Solana tokens", trending: "Trending Solana tokens", gainers: "Top gainers on Solana", busiest: "Most traded on Solana" };
type Props = { params: Promise<{ view: string }>; searchParams: Promise<{ show?: string | string[] }> };
const known = (v: string): v is View => (VIEWS as readonly string[]).includes(v);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { view } = await params;
  return { title: known(view) ? TITLES[view] : "Not found" };
}

export default async function Page({ params, searchParams }: Props) {
  const { view } = await params, { show } = await searchParams;
  if (!known(view)) notFound();
  return <Explore key={view} view={view} show={show === "green" || show === "amber" || show === "red" ? show : null} />;
}
