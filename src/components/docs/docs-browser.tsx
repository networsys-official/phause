"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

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

  const categories = Array.from(new Set(cards.map((card) => card.category)));
  const q = query.trim().toLowerCase();
  const matches = cards.filter((card) => !q || `${card.title} ${card.summary} ${card.category} ${card.keywords}`.toLowerCase().includes(q));
  const groups = categories
    .filter((name) => category === "All" || name === category)
    .map((name) => ({ name, items: matches.filter((card) => card.category === name) }))
    .filter((group) => group.items.length > 0);
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
      <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        <div className="relative">
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search guides"
            aria-label="Search documentation"
            className="w-full rounded-lg border border-white/10 bg-slate-900/60 py-2.5 pl-3 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-white/15 px-1.5 text-[10px] text-slate-500">/</kbd>
        </div>

        <nav aria-label="Categories" className="mt-4 flex gap-1 overflow-x-auto lg:flex-col">
          {["All", ...categories].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
              className={`flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition ${category === name ? "bg-cyan-500/10 font-medium text-cyan-200" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
            >
              <span>{name === "All" ? "All guides" : name}</span>
              <span className="text-xs text-slate-500">{name === "All" ? matches.length : matches.filter((card) => card.category === name).length}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 space-y-10">
        {query ? <p className="text-sm text-slate-400">{total} {total === 1 ? "result" : "results"} for “{query}”</p> : null}

        {groups.map((group) => (
          <section key={group.name}>
            <h2 className="mb-3 text-lg font-semibold text-white">{group.name}</h2>
            <ul className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-slate-900/40">
              {group.items.map((card) => (
                <li key={card.slug}>
                  <Link href={`/knowledge-base/${card.slug}`} className="group flex items-center gap-4 px-5 py-4 transition hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400">
                    <span aria-hidden className="w-6 shrink-0 font-mono text-xs text-slate-500 group-hover:text-cyan-300">
                      {String(cards.filter((c) => c.category === card.category).indexOf(card) + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-white group-hover:text-cyan-100">{card.title}</span>
                      <span className="mt-1 block text-sm leading-6 text-slate-400">{card.summary}</span>
                    </span>
                    <span className="hidden shrink-0 text-xs text-slate-500 md:block">{card.readMinutes} min read</span>
                    <span aria-hidden className="shrink-0 text-slate-600 transition group-hover:translate-x-1 group-hover:text-cyan-300">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {total === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">
            No guides match your search. Try a different word, or choose All guides.
          </div>
        ) : null}
      </div>
    </div>
  );
}
