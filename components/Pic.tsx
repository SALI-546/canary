"use client";
import { useState } from "react";

export function Pic({ src, name }: { src: string | null; name: string }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return <span className="pic" aria-hidden="true">{[...name][0]?.toUpperCase() ?? "?"}</span>;
  // Token art comes from arbitrary hosts, so next/image's allowlist doesn't fit.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="pic" src={src} alt="" loading="lazy" onError={() => setBad(true)} />;
}
