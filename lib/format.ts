export { usd } from "./verdict";

export function price(n: number | null): string {
  if (n === null) return "n/a";
  if (n === 0) return "$0";
  if (n >= 0.99995) return `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  // Tiny prices use the subscript convention: $0.0₅123 means five zeros after the point.
  n = Number(n.toPrecision(4));
  const zeros = -Math.floor(Math.log10(n)) - 1;
  if (zeros < 4) return `$${n.toFixed(zeros + 4)}`;
  const sub = String(zeros).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[+d]);
  return `$0.0${sub}${Math.round(n * 10 ** (zeros + 4))}`;
}

export function change(n: number | null): string {
  if (n === null) return "n/a";
  const a = Math.abs(n);
  return `${n < 0 ? "-" : "+"}${a >= 1e6 ? `${(a / 1e6).toFixed(0)}M` : a >= 1000 ? `${(a / 1000).toFixed(a >= 10_000 ? 0 : 1)}k` : a.toFixed(a >= 100 ? 0 : 1)}%`;
}
export const toneOf = (n: number | null) => (n === null || n === 0 ? "none" : n > 0 ? "green" : "red");

/** Dollars a person would receive. Keeps cents when they matter. */
export function cash(n: number): string {
  if (n <= 0) return "$0";
  if (n < 0.01) return "under 1¢";
  if (n < 1) return `${Math.max(1, Math.round(n * 100))}¢`;
  if (n < 10) return `$${n.toFixed(2)}`;
  return n < 1_000_000 ? `$${Math.round(n).toLocaleString("en-US")}` : `$${(n / 1e6).toFixed(2)}M`;
}
