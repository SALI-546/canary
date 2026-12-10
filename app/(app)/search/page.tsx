import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { SearchResults } from "@/components/SearchResults";

export const metadata = { title: "Spot copies", description: "Anyone can copy a token's name. See which one is the original." };
const POPULAR = ["USDC", "Pepe", "Bonk", "Trump", "WIF"];

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q ?? "").trim().slice(0, 60);
  return (
    <>
      <div className="ph"><div><h1>{query ? `Results for “${query}”` : "Spot copies"}</h1><p>Anyone can copy a token&apos;s name. See which one is the original.</p></div></div>
      <div className="picker"><SearchBox placeholder="Type a token's name" />
        <div className="chips"><span className="mute">Often copied</span>{POPULAR.map((p) => <Link key={p} href={`/search?q=${p.toLowerCase()}`} aria-current={p.toLowerCase() === (query || "usdc").toLowerCase() ? "page" : undefined}>{p}</Link>)}</div></div>
      {query.length > 1 ? <SearchResults key={query} q={query} /> : <SearchResults q="usdc" />}
    </>
  );
}
