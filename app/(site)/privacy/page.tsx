import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy and terms", description: "What Canary sees, what it keeps, and what it can't promise." };

export default function Page() {
  return (
    <article className="proof prose">
      <header><h1>Privacy and terms</h1><p>The short version: no accounts, no cookies, no tracking, and no way to touch your money.</p></header>
      <section><h2>What Canary sees</h2>
        <p>When you check a token or a wallet, our server receives that public address and your IP address. The IP address is used to stop one visitor from overloading the service. It sits in memory for about a minute and we don&apos;t save it. Our hosting provider may keep ordinary access logs.</p>
        <p>To answer you, we send the token or wallet address to CoinGecko, Jupiter and a Solana node. Token pictures load from the sites that host them, so those sites see your IP address.</p></section>
      <section><h2>What stays on your device</h2>
        <p>Your watchlist and your connected wallet&apos;s public address are saved in this browser. Disconnect, or clear your browser data, and they are gone.</p></section>
      <section><h2>What Canary can&apos;t do</h2>
        <p>It can&apos;t sign, send, buy or sell anything. Connecting a wallet only reads its public address. Any page that looks like Canary and asks for a signature or a secret phrase is a scam.</p></section>
      <section><h2>Terms</h2>
        <p>Canary is a free tool that explains public data. It isn&apos;t financial advice. Quotes change by the second, data can be late or wrong, and a token with a clean result can still lose all its value. You decide what to do with what you read here, and you use Canary at your own risk.</p></section>
    </article>
  );
}
