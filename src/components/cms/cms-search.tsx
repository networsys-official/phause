"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { SearchHit } from "@/app/api/cms/search/route";

export function CmsSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<{ term: string; hits: SearchHit[]; error: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const term = q.trim();
  const ready = result !== null && result.term === term;
  const hits = ready ? result.hits : [];
  const loading = term.length >= 2 && !ready;
  const failed = ready && result.error;

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/cms/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
        .then((data: { hits?: SearchHit[] }) => {
          setResult({ term, hits: data.hits ?? [], error: false });
          setActive(0);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setResult({ term, hits: [], error: true });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  const go = (hit: SearchHit | undefined) => {
    if (!hit) return;
    setOpen(false);
    setQ("");
    router.push(hit.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, hits.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); go(hits[active]); }
    else if (e.key === "Escape") { setOpen(false); inputRef.current?.blur(); }
  };

  const showPanel = open && term.length >= 2;

  return (
    <div ref={boxRef} className="relative w-full xl:w-[420px]">
      <input
        ref={inputRef}
        type="search"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search content, pages, blog, media...  ( / )"
        aria-label="Search content"
        className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 py-2.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20"
      />
      <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-500">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
          <circle cx="11" cy="11" r="6" />
          <path d="M16 16L21 21" strokeLinecap="round" />
        </svg>
      </div>

      {showPanel ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-700 bg-[#0b1218] p-2 shadow-2xl">
          {loading ? <p className="p-3 text-sm text-slate-400">Searching…</p> : null}
          {failed ? <p className="p-3 text-sm text-rose-300">Search failed. Try again.</p> : null}
          {ready && !failed && hits.length === 0 ? <p className="p-3 text-sm text-slate-400">No results for “{q.trim()}”.</p> : null}
          {hits.map((hit, i) => (
            <div key={`${hit.group}-${hit.path}`}>
              {i === 0 || hits[i - 1].group !== hit.group ? (
                <p className="px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">{hit.group}</p>
              ) : null}
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(hit)}
                className={`flex w-full flex-col rounded-xl px-3 py-2 text-left ${i === active ? "bg-cyan-500/10" : "hover:bg-white/5"}`}
              >
                <span className="truncate text-sm font-medium text-slate-100">{hit.title}</span>
                <span className="truncate text-xs text-cyan-300">{hit.path}</span>
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
