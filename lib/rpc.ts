import "server-only";

// Tried in order. The public nodes need no account; a free private one (SOLANA_RPC_URL) is steadier.
const NODES = [process.env.SOLANA_RPC_URL, "https://api.mainnet-beta.solana.com", "https://solana-rpc.publicnode.com"].filter((u): u is string => !!u);

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Solana JSON-RPC: moves on to the next node when one is busy or refuses. */
export async function rpc(method: string, params: unknown[]): Promise<any> {
  let problem = "";
  // Simulations go to the roomier public node first unless a private one is set. (It caps bulk reads at 10 accounts.)
  const order = method === "simulateTransaction" && !process.env.SOLANA_RPC_URL ? [...NODES].reverse() : NODES;
  for (const url of order) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      const body = await r.json();
      if (r.ok && !body.error) return body.result;
      problem = `${r.status} ${body.error?.message ?? ""}`;
    } catch (e) { problem = String(e); }
  }
  throw new Error(`RPC ${method} ${problem}`);
}
