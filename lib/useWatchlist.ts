"use client";
import { useSyncExternalStore } from "react";
import { ADDRESS } from "./types";

// Saved in this browser only: no account, nothing sent to a server to store.
const KEY = "canary.watchlist";
export const MAX_WATCHED = 24;
const subs = new Set<() => void>();
const read = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } };
const subscribe = (f: () => void) => {
  subs.add(f); window.addEventListener("storage", f);
  return () => { subs.delete(f); window.removeEventListener("storage", f); };
};

export function useWatchlist() {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  const list = raw.split(",").filter((a) => ADDRESS.test(a)).slice(0, MAX_WATCHED);
  const toggle = (address: string) => {
    const next = list.includes(address) ? list.filter((a) => a !== address) : [address, ...list].slice(0, MAX_WATCHED);
    try { localStorage.setItem(KEY, next.join(",")); } catch { /* private mode: not saved */ }
    subs.forEach((f) => f());
  };
  return { list, toggle };
}
