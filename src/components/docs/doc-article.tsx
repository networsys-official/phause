import Link from "next/link";
import type { DocArticleView } from "@/features/docs/docs-types";
import { DocsSidebar, type SidebarGroup } from "./docs-sidebar";

type NavLink = { slug: string; title: string } | null;

export function DocArticle({ article, groups, prev, next }: { article: DocArticleView; groups: SidebarGroup[]; prev: NavLink; next: NavLink }) {
  const updated = new Date(article.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const hasTip = Boolean(article.tipTitle || article.tipText);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)_210px]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
            <DocsSidebar groups={groups} activeSlug={article.slug} />
          </div>
        </aside>

        <details className="rounded-xl border border-white/10 bg-slate-900/60 p-4 lg:hidden">
          <summary className="cursor-pointer text-sm font-semibold text-white">Browse documentation</summary>
          <div className="mt-4">
            <DocsSidebar groups={groups} activeSlug={article.slug} />
          </div>
        </details>

        <article className="min-w-0">
          <div className="text-sm text-slate-500">
            <Link href="/docs" className="hover:text-cyan-200">
              Docs
            </Link>
            <span className="mx-2">/</span>
            <span className="text-slate-300">{article.category}</span>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">{article.title}</h1>
          {article.summary ? <p className="mt-4 text-lg leading-8 text-slate-400">{article.summary}</p> : null}

          <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-400">
            <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-cyan-200">{article.category}</span>
            <span className="rounded-full border border-white/10 px-3 py-1">{article.steps.length} steps</span>
            <span className="rounded-full border border-white/10 px-3 py-1">{article.readMinutes} min read</span>
            <span className="rounded-full border border-white/10 px-3 py-1">Updated {updated}</span>
          </div>

          {article.intro ? <p className="mt-8 border-l-2 border-cyan-400/60 pl-5 text-base leading-7 text-slate-300">{article.intro}</p> : null}

          <div className="mt-10 space-y-8">
            {article.steps.map((step, index) => (
              <section key={`${step.title}-${index}`} id={`step-${index + 1}`} className="scroll-mt-28 rounded-2xl border border-white/10 bg-slate-900/60 p-6 md:p-8">
                <div className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-base font-bold text-slate-950">{index + 1}</span>
                  <h2 className="pt-1.5 text-xl font-semibold leading-7 text-white">{step.title}</h2>
                </div>

                {step.intro ? <p className="mt-4 text-sm leading-7 text-slate-300">{step.intro}</p> : null}

                {step.items.length ? (
                  <ul className="mt-5 space-y-4">
                    {step.items.map((item, itemIndex) => (
                      <li key={`${item.label}-${itemIndex}`} className="flex gap-3">
                        <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                        <p className="text-sm leading-7 text-slate-300">
                          {item.label ? <span className="font-semibold text-white">{item.label}</span> : null}
                          {item.label && item.text ? <span className="text-slate-500"> — </span> : null}
                          {item.text}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {step.image ? (
                  <figure className="mt-6">
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-950 shadow-xl shadow-black/30">
                      <div className="flex items-center gap-1.5 border-b border-white/10 bg-slate-900 px-4 py-2.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                      </div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={step.image} alt={step.caption || step.title} loading="lazy" className="block h-auto w-full" />
                    </div>
                    {step.caption ? <figcaption className="mt-3 text-center text-xs text-slate-500">Figure {index + 1}: {step.caption}</figcaption> : null}
                  </figure>
                ) : null}
              </section>
            ))}
          </div>

          {hasTip ? (
            <aside className="mt-10 flex gap-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-6">
              <svg className="mt-0.5 h-6 w-6 shrink-0 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z" />
              </svg>
              <div>
                <div className="font-semibold text-amber-100">Tip: {article.tipTitle}</div>
                <p className="mt-1 text-sm leading-6 text-amber-50/80">{article.tipText}</p>
              </div>
            </aside>
          ) : null}

          {article.bestPractices.length ? (
            <section id="best-practices" className="mt-12 scroll-mt-28">
              <h2 className="text-2xl font-semibold text-white">Best practices</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {article.bestPractices.map((item, index) => (
                  <div key={`${item.label}-${index}`} className="rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-5">
                    <div className="flex items-center gap-2 font-semibold text-emerald-200">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m5 13 4 4L19 7" />
                      </svg>
                      {item.label}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{item.text}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <nav className="mt-14 grid gap-4 border-t border-white/10 pt-8 sm:grid-cols-2" aria-label="Previous and next guide">
            {prev ? (
              <Link href={`/docs/${prev.slug}`} className="rounded-xl border border-white/10 p-4 transition hover:border-cyan-400/40">
                <div className="text-xs text-slate-500">← Previous</div>
                <div className="mt-1 font-medium text-white">{prev.title}</div>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/docs/${next.slug}`} className="rounded-xl border border-white/10 p-4 text-right transition hover:border-cyan-400/40">
                <div className="text-xs text-slate-500">Next →</div>
                <div className="mt-1 font-medium text-white">{next.title}</div>
              </Link>
            ) : null}
          </nav>
        </article>

        <aside className="hidden xl:block lg:col-start-3">
          <div className="sticky top-24">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">On this page</div>
            <ul className="space-y-2 border-l border-white/10 text-sm">
              {article.steps.map((step, index) => (
                <li key={`${step.title}-${index}`}>
                  <a href={`#step-${index + 1}`} className="-ml-px block border-l border-transparent pl-4 text-slate-400 hover:border-cyan-400 hover:text-cyan-200">
                    {index + 1}. {step.title}
                  </a>
                </li>
              ))}
              {article.bestPractices.length ? (
                <li>
                  <a href="#best-practices" className="-ml-px block border-l border-transparent pl-4 text-slate-400 hover:border-cyan-400 hover:text-cyan-200">
                    Best practices
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
