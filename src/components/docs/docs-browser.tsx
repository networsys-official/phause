"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

export type DocCard = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  readMinutes: number;
  stepCount: number;
  keywords: string;
};

export function DocsBrowser({ cards }: { cards: DocCard[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === "/" && !(target && /^(input|textarea|select)$/i.test(target.tagName))) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const categories = useMemo(() => Array.from(new Set(cards.map((card) => card.category))), [cards]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (card: DocCard) => !q || `${card.title} ${card.summary} ${card.category} ${card.keywords}`.toLowerCase().includes(q);
    return categories
      .filter((name) => category === "All" || name === category)
      .map((name) => ({ name, items: cards.filter((card) => card.category === name && match(card)) }))
      .filter((group) => group.items.length > 0);
  }, [cards, categories, category, query]);

  const total = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-white/10">
        <div className="relative w-full pb-3 lg:w-80">
          <svg className="pointer-events-none absolute left-3 top-[calc(50%-6px)] h-4 w-4 -translate-y-1/2 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search guides"
            aria-label="Search documentation"
            className="w-full rounded-md border border-white/10 bg-slate-900/60 py-2 pl-9 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
          />
          <kbd className="pointer-events-none absolute right-3 top-[calc(50%-6px)] -translate-y-1/2 rounded border border-white/15 px-1.5 text-[10px] text-slate-500">/</kbd>
        </div>
        <div className="-mb-px flex gap-6 overflow-x-auto [scrollbar-width:none]" role="tablist" aria-label="Categories">
          {["All", ...categories].map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={category === name}
              onClick={() => setCategory(name)}
              className={`shrink-0 whitespace-nowrap border-b-2 pb-3 text-sm transition ${category === name ? "border-cyan-400 font-medium text-white" : "border-transparent text-slate-400 hover:text-white"}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {query ? <p className="mt-6 text-sm text-slate-400">{total} {total === 1 ? "result" : "results"} for “{query}”</p> : null}

      <div className="mt-8 space-y-12">
        {groups.map((group) => (
          <section key={group.name} aria-labelledby={`cat-${group.name}`}>
            <div className="flex items-baseline gap-3">
              <h2 id={`cat-${group.name}`} className="text-base font-semibold text-white">{group.name}</h2>
              <span className="text-xs text-slate-500">{group.items.length}</span>
            </div>
            <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {group.items.map((card) => (
                <li key={card.slug}>
                  <Link
                    href={`/knowledge-base/${card.slug}`}
                    className="group flex h-full flex-col rounded-xl border border-white/10 bg-slate-900/70 transition hover:border-cyan-400/50 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <div className="flex flex-1 gap-4 p-5">
                      <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-slate-950 font-mono text-xs text-cyan-300">
                        {String(cards.filter((c) => c.category === card.category).indexOf(card) + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold leading-6 text-white">{card.title}</h3>
                        <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-300">{card.summary}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/10 px-5 py-3 text-xs text-slate-400">
                      <span>{card.stepCount} {card.stepCount === 1 ? "section" : "sections"} · {card.readMinutes} min read</span>
                      <span aria-hidden className="font-medium text-cyan-300 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">Read guide →</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {total === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">
          No guides match “{query}”. Try a different word, or choose All.
        </div>
      ) : null}
    </div>
  );
}
