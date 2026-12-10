"use client";
import { Bird } from "@/components/Bird";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap lost amber">
      <Bird level="amber" />
      <h1>Something broke on our side.</h1>
      <p className="mute">Nothing happened to your wallet or your tokens.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </div>
  );
}
