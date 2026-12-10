import { Watchlist } from "@/components/Watchlist";

export const metadata = { title: "Watchlist" };

export default function Page() {
  return <><div className="ph"><div><h1>Watchlist</h1><p>Verdicts refresh every minute.</p></div></div><Watchlist /></>;
}
