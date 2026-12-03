"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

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

  const categories = useMemo(() => ["All", ...Array.from(new Set(cards.map((card) => card.category)))], [cards]);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((card) => {
      if (category !== "All" && card.category !== category) return false;
      if (!q) return true;
      return `${card.title} ${card.summary} ${card.category} ${card.keywords}`.toLowerCase().includes(q);
    });
  }, [cards, query, category]);

  return (
    <div>
      <div className="relative mx-auto max-w-2xl">
        <svg className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search guides, steps and settings…"
          aria-label="Search documentation"
          className="w-full rounded-2xl border border-white/10 bg-slate-900/80 py-4 pl-12 pr-4 text-base text-white placeholder:text-slate-500 shadow-lg shadow-black/20 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
        />
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {categories.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setCategory(name)}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${
              category === name ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-100" : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {results.map((card) => (
          <Link
            key={card.slug}
            href={`/knowledge-base/${card.slug}`}
            className="group flex flex-col rounded-2xl border border-white/10 bg-slate-900/60 p-6 transition hover:-translate-y-0.5 hover:border-cyan-400/40 hover:bg-slate-900"
          >
            <span className="w-fit rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200">{card.category}</span>
            <h3 className="mt-4 text-xl font-semibold text-white group-hover:text-cyan-100">{card.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-400">{card.summary}</p>
            <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
              <span>
                {card.stepCount} {card.stepCount === 1 ? "section" : "sections"} · {card.readMinutes} min read
              </span>
              <span className="text-cyan-300 transition group-hover:translate-x-1">Read guide →</span>
            </div>
          </Link>
        ))}
      </div>

      {results.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-white/15 p-10 text-center text-slate-400">
          No guides match “{query}”. Try a different word, or clear the category filter.
        </div>
      ) : null}
    </div>
  );
}
