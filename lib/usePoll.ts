"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type State<T> = { url: string; data: T | null; error: string };

/** Fetch now, then every `ms` while the tab is visible. Keeps the last good data on failure. */
export function usePoll<T>(url: string, ms: number) {
  const [state, setState] = useState<State<T>>({ url, data: null, error: "" });
  const [now, setNow] = useState(0);
  const wait = useRef(0); // no more asking before this time

  const load = useCallback(async (signal?: AbortSignal) => {
    let error = "Can't reach Canary. Check your connection.";
    try {
      const r = await fetch(url, { signal });
      const body = await r.json();
      if (signal?.aborted) return;
      // A malformed address never gets better. An unknown one can: CoinGecko may still be catching up with a token seconds old.
      wait.current = r.status === 400 ? Infinity : r.status === 404 ? Date.now() + 60_000 : 0;
      if (r.ok) { setNow(Date.now()); return setState({ url, data: body, error: "" }); }
      error = body.error ?? error;
    } catch { if (signal?.aborted) return; }
    setState((s) => ({ url, data: s.url === url ? s.data : null, error }));
  }, [url]);

  useEffect(() => {
    const c = new AbortController();
    const first = setTimeout(() => load(c.signal), 0);
    wait.current = 0;
    const poll = setInterval(() => { if (!document.hidden && Date.now() >= wait.current) load(c.signal); }, ms);
    const tick = setInterval(() => setNow(Date.now()), 5000);
    return () => { c.abort(); clearTimeout(first); clearInterval(poll); clearInterval(tick); };
  }, [load, ms]);

  const current = state.url === url;
  return { data: current ? state.data : null, error: current ? state.error : "", now, retry: () => load(), last: state };
}

/** The API dates the trading pool, not the token. So it's only called a birth when it's recent, and never for a
 *  token CoinGecko already knows: that one has simply moved to a new pool. */
export function birth(iso: string | null, now: number, known = false): string {
  if (!iso) return "";
  const days = (now - Date.parse(iso)) / 86_400_000;
  return days >= 7 ? `trading for ${ago(iso, now)}+` : known ? `pool opened ${ago(iso, now)} ago` : `born ${ago(iso, now)} ago`;
}

export function ago(iso: string | null, now: number): string {
  if (!iso) return "unknown";
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return `${Math.floor(s)}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86_400) return `${Math.floor(s / 3600)}h`;
  if (s < 86_400 * 365) return `${Math.floor(s / 86_400)}d`;
  return `${Math.floor(s / (86_400 * 365))}y`;
}
