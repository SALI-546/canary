import type { ReactNode } from "react";

/** CoinGecko asks to be named next to its data, with a link. */
export const COINGECKO = "https://www.coingecko.com/en/api?utm_source=canary&utm_medium=referral";

export function Source({ what = "Data provided by", children }: { what?: string; children?: ReactNode }) {
  return <p className="source">{what} <a href={COINGECKO} target="_blank" rel="noreferrer">CoinGecko</a>{children && "."}{children}</p>;
}
