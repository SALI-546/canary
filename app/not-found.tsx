import Link from "next/link";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { Bird } from "@/components/Bird";

export default function NotFound() {
  return (
    <><SiteHeader /><main className="wrap lost red" id="main">
      <Bird level="red" />
      <h1>Nothing lives here.</h1>
      <p className="mute">The page may have moved, or the link is wrong.</p>
      <div className="row"><Link className="btn" href="/">Check a token</Link><Link className="btn quiet" href="/explore/new">See new tokens</Link></div>
    </main><Footer /></>
  );
}
