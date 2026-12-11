"use client";
import { MagnifyingGlassIcon, SealCheckIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ADDRESS, type Suggestion } from "@/lib/types";
import { Pic } from "./Pic";

type Props = { big?: boolean; hotkey?: boolean; placeholder?: string; cta?: string; onPick?: (address: string) => void };

/** Search with instant results. Without `onPick` it opens the token's page. */
export function SearchBox({ big, hotkey, placeholder = "Search a token", cta, onPick }: Props) {
  const router = useRouter(), id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; list: Suggestion[] | null } | null>(null); // a null list: the search itself failed
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const [error, setError] = useState("");
  const query = q.trim();
  const list = open && query.length > 1 && found?.q === query ? found.list ?? [] : [];

  useEffect(() => {
    if (query.length < 2 || ADDRESS.test(query)) return;
    const c = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/suggest?q=${encodeURIComponent(query)}`, { signal: c.signal });
        setFound({ q: query, list: r.ok ? await r.json() : null });
        setAt(-1);
      } catch { if (!c.signal.aborted) setFound({ q: query, list: null }); }
    }, 300);
    return () => { c.abort(); clearTimeout(t); };
  }, [query]);

  useEffect(() => {
    if (!hotkey) return;
    const f = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest("input, textarea, select")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [hotkey]);

  const go = (address: string) => {
    setQ(""); setOpen(false); setError(""); input.current?.blur();
    if (onPick) onPick(address); else router.push(`/token/${address}`);
  };
  const submit = () => {
    const hit = at >= 0 ? list[at] : undefined;
    if (hit) return go(hit.address);
    if (ADDRESS.test(query)) return go(query);
    if (/^0x[0-9a-f]{40}$/i.test(query)) return setError("That's an Ethereum-style address. Canary only checks Solana tokens.");
    if (query.length < 2) return setError("Type a token's name, or paste its address.");
    // The list arrives a moment after the typing stops, so an early Enter isn't a mistake.
    if (onPick) {
      if (found?.q !== query) return setError("Still looking. Try again in a second.");
      if (!found.list) return setError("Search isn't answering. Paste the token's address instead.");
      return found.list[0] ? go(found.list[0].address) : setError("No Solana token by that name. Try another, or paste its address.");
    }
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className={`search ${big ? "big" : ""}`} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <form className="field" role="search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <MagnifyingGlassIcon size={big ? 20 : 17} weight="bold" aria-hidden />
        <input ref={input} value={q} placeholder={placeholder} maxLength={60} autoComplete="off" spellCheck={false}
          role="combobox" aria-label="Token name or address" aria-expanded={list.length > 0} aria-controls={id} aria-activedescendant={at >= 0 ? `${id}-${at}` : undefined}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setError(""); }}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setOpen(false); input.current?.blur(); }
            if (!list.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
            e.preventDefault();
            setAt((i) => (e.key === "ArrowDown" ? (i + 1) % list.length : (i <= 0 ? list.length : i) - 1));
          }} />
        {hotkey && !q && <kbd>/</kbd>}
        {cta && <button className="btn">{cta}</button>}
      </form>
      {error && <p className="err" role="alert">{error}</p>}
      {list.length > 0 && (
        <ul className="drop" id={id} role="listbox" aria-label="Matching tokens">
          {list.map((s, i) => (
            <li key={s.address} id={`${id}-${i}`} role="option" aria-selected={i === at}
              onMouseDown={(e) => { e.preventDefault(); go(s.address); }}>
              <Pic src={s.image} name={s.name} />
              <span className="who-t"><b>{s.name}</b><small>{s.symbol} · {s.address.slice(0, 4)}…{s.address.slice(-4)}</small></span>
              {s.original ? <span className="seal"><SealCheckIcon size={17} weight="fill" aria-hidden />The original</span> : (s.pool ?? Infinity) < 1000 && <span className="red tone">Empty pool</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
