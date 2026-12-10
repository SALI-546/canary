"use client";
import { useCallback, useEffect, useState } from "react";

type State<T> = { url: string; data: T | null; error: string };

/** Fetch now, then every `ms` while the tab is visible. Keeps the last good data on failure. */
export function usePoll<T>(url: string, ms: number) {
  const [state, setState] = useState<State<T>>({ url, data: null, error: "" });
  const [now, setNow] = useState(0);

  const load = useCallback(async (signal?: AbortSignal) => {
    let error = "Can't reach Canary. Check your connection.";
    try {
      const r = await fetch(url, { signal });
      const body = await r.json();
      if (signal?.aborted) return;
      if (r.ok) { setNow(Date.now()); return setState({ url, data: body, error: "" }); }
      error = body.error ?? error;
    } catch { if (signal?.aborted) return; }
    setState((s) => ({ url, data: s.url === url ? s.data : null, error }));
  }, [url]);

  useEffect(() => {
    const c = new AbortController();
    const first = setTimeout(() => load(c.signal), 0);
    const poll = setInterval(() => { if (!document.hidden) load(c.signal); }, ms);
    const tick = setInterval(() => setNow(Date.now()), 5000);
    return () => { c.abort(); clearTimeout(first); clearInterval(poll); clearInterval(tick); };
  }, [load, ms]);

  const current = state.url === url;
  return { data: current ? state.data : null, error: current ? state.error : "", now, retry: () => load(), last: state };
}

/** The API dates the trading pool, not the token, so only call it a birth when it's recent. */
export function birth(iso: string | null, now: number): string {
  if (!iso) return "";
  const days = (now - Date.parse(iso)) / 86_400_000;
  return days < 7 ? `born ${ago(iso, now)} ago` : `trading for ${ago(iso, now)}+`;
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
