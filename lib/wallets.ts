import { ADDRESS } from "./types";

// Wallet Standard: how Phantom, Solflare, Backpack and others announce themselves to a page.
type Account = { address: string };
export type StdWallet = { name: string; icon?: string; chains: readonly string[]; features: Record<string, unknown> };
type Connect = { connect(): Promise<{ accounts: readonly Account[] }> };

export function findWallets(): StdWallet[] {
  const found: StdWallet[] = [];
  const api = Object.freeze({ register: (...w: StdWallet[]) => { found.push(...w); return () => {}; } });
  const onRegister = (e: Event) => { (e as CustomEvent<(a: typeof api) => void>).detail(api); };
  window.addEventListener("wallet-standard:register-wallet", onRegister);
  window.dispatchEvent(new CustomEvent("wallet-standard:app-ready", { detail: api }));
  window.removeEventListener("wallet-standard:register-wallet", onRegister);
  return found.filter((w, i) => w.chains.some((c) => c.startsWith("solana:")) && "standard:connect" in w.features && found.findIndex((x) => x.name === w.name) === i);
}

/** Asks for the public address, and nothing else. Canary has no code that requests a signature. */
export async function connect(w: StdWallet): Promise<string | null> {
  const { accounts } = await (w.features["standard:connect"] as Connect).connect();
  return accounts.map((a) => a.address).find((a) => ADDRESS.test(a)) ?? null;
}
