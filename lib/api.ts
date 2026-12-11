import "server-only";
import { ApiError } from "./coingecko";

// Fixed one-minute window per visitor. In memory, so it is per server instance:
// it stops one visitor draining the API quota, not a distributed attack.
const hits = new Map<string, { n: number; reset: number }>();
const LIMIT = 150;
let swept = 0;

export function allowed(from: { get(name: string): string | null }, cost: number): boolean {
  const ip = from.get("x-real-ip") ?? from.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  // Addresses are forgotten within a minute or two of their last visit, as the privacy page says.
  if (now - swept > 60_000 || hits.size > 5000) { swept = now; for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }
  const h = hits.get(ip);
  if (!h || h.reset < now) { hits.set(ip, { n: cost, reset: now + 60_000 }); return true; }
  h.n += cost;
  return h.n <= LIMIT;
}

/** Rate limit + uniform errors. Internal details are logged, never returned. */
export async function handle(req: Request, opts: { cost?: number; maxAge?: number; fail: string }, run: () => Promise<unknown>) {
  const busy = (error: string) => Response.json({ error }, { status: 429, headers: { "Retry-After": "60" } });
  if (!allowed(req.headers, opts.cost ?? 1)) return busy("Too many requests. Wait a minute and try again.");
  try {
    const cache = opts.maxAge ? `public, s-maxage=${opts.maxAge}` : "no-store";
    return Response.json(await run(), { headers: { "Cache-Control": cache } });
  } catch (e) {
    if (e instanceof BadInput) return Response.json({ error: e.message }, { status: 400 });
    // Cached for a minute, so asking again for a token that doesn't exist costs nothing.
    if (e instanceof ApiError && e.status === 404) return Response.json({ error: "CoinGecko doesn't know this token." }, { status: 404, headers: { "Cache-Control": "public, s-maxage=60" } });
    if (e instanceof ApiError && e.status === 429) return busy("Canary is busy right now. Try again in a minute.");
    console.error(opts.fail, e);
    return Response.json({ error: opts.fail }, { status: 502 });
  }
}

export class BadInput extends Error {}
