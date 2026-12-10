"use client";
import { useSyncExternalStore } from "react";
import { ADDRESS } from "./types";

// The connected wallet's public address, remembered in this browser only. There is no account and no session.
const KEY = "canary.wallet";
const subs = new Set<() => void>();
const read = () => { try { const a = localStorage.getItem(KEY) ?? ""; return ADDRESS.test(a) ? a : ""; } catch { return memory; } };
let memory = "";
const subscribe = (f: () => void) => {
  subs.add(f); window.addEventListener("storage", f);
  return () => { subs.delete(f); window.removeEventListener("storage", f); };
};

export function setAccount(address: string) {
  memory = address;
  try { if (address) localStorage.setItem(KEY, address); else localStorage.removeItem(KEY); } catch { /* private mode: kept until the page closes */ }
  subs.forEach((f) => f());
}
export const useAccount = () => useSyncExternalStore(subscribe, read, () => "");

/** Any part of the page can open the connect window, which lives in the header. */
export const openConnect = () => window.dispatchEvent(new Event("canary:connect"));
