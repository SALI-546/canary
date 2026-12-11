import type { Metadata } from "next";
import { REPO } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy and terms", description: "What Canary sees, what it keeps, and what it can't promise." };

export default function Page() {
  return (
    <article className="proof prose">
      <header><h1>Privacy and terms</h1><p>The short version: no accounts, no cookies, no tracking, and no way to touch your money.</p></header>
      <section><h2>What Canary sees</h2>
        <p>When you check a token or a wallet, our server receives that public address and your IP address. The IP address is used to stop one visitor from overloading the service. It is held in memory for a minute or two and never saved. Our hosting provider, Vercel, may keep ordinary access logs.</p>
        <p>To answer you, we pass some of it on, never with your IP address. A token&apos;s address goes to CoinGecko. The token and the amount you are testing go to Jupiter. A wallet&apos;s address, or a sale you ask us to prove, goes to a Solana node run by Helius, or to a public one if Helius doesn&apos;t answer. Token pictures load from the sites that host them, so those sites do see your IP address.</p></section>
      <section><h2>What stays on your device</h2>
        <p>Your watchlist and your connected wallet&apos;s public address are saved in this browser. Disconnect, or clear your browser data, and they are gone.</p></section>
      <section><h2>What Canary can&apos;t do</h2>
        <p>It can&apos;t sign, send, buy or sell anything. Connecting a wallet only reads its public address. Any page that looks like Canary and asks for a signature or a secret phrase is a scam.</p></section>
      <section><h2>Terms</h2>
        <p>Canary is a free tool that explains public data. It isn&apos;t financial advice. Quotes change by the second, data can be late or wrong, and a token with a clean result can still lose all its value. You decide what to do with what you read here, and you use Canary at your own risk.</p>
        <p>Canary was built for a hackathon in December 2026. Its live data runs on a CoinGecko API plan granted for that event, through 31 December 2026.</p></section>
      <section><h2>Questions, or a wrong verdict</h2>
        <p>The code is public. <a className="link" href={`${REPO}/issues`} target="_blank" rel="noreferrer">Open an issue on GitHub</a> and we will look at it.</p></section>
    </article>
  );
}
