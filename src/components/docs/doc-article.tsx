import Link from "next/link";
import { getVideoEmbed, type DocArticleView, type DocItem } from "@/features/docs/docs-types";
import { DocsSidebar, type SidebarGroup } from "./docs-sidebar";
import { DocsToc, type TocItem } from "./docs-toc";

type NavLink = { slug: string; title: string } | null;

const LIST_KINDS = ["bullet", "number", "check"];

function Lead({ item }: { item: DocItem }) {
  return (
    <>
      {item.label ? <span className="font-semibold text-white">{item.label}</span> : null}
      {item.label && item.text ? <span className="text-slate-500"> — </span> : null}
      {item.text}
    </>
  );
}

function Items({ items }: { items: DocItem[] }) {
  const groups: { kind: string; items: DocItem[] }[] = [];
  for (const item of items) {
    const kind = item.kind ?? "bullet";
    const last = groups[groups.length - 1];
    if (last && last.kind === kind && LIST_KINDS.includes(kind)) last.items.push(item);
    else groups.push({ kind, items: [item] });
  }

  return (
    <div className="mt-5 space-y-4">
      {groups.map((group, gi) => {
        if (group.kind === "h") {
          return <h3 key={gi} className="pt-2 text-sm font-semibold uppercase tracking-wide text-cyan-200">{group.items[0].text}</h3>;
        }
        if (group.kind === "p") {
          return <p key={gi} className="whitespace-pre-line text-[15px] leading-7 text-slate-300"><Lead item={group.items[0]} /></p>;
        }
        if (group.kind === "note") {
          return (
            <div key={gi} className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-50/90">
              {group.items[0].label ? <div className="mb-1 font-semibold text-amber-200">{group.items[0].label}</div> : null}
              {group.items[0].text}
            </div>
          );
        }
        if (group.kind === "code") {
          return (
            <pre key={gi} className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950 p-4 text-xs leading-6 text-cyan-100">
              <code>{group.items[0].text}</code>
            </pre>
          );
        }
        if (group.kind === "number") {
          return (
            <ol key={gi} className="space-y-3">
              {group.items.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-cyan-400/40 bg-cyan-500/10 text-xs font-semibold text-cyan-200">{i + 1}</span>
                  <p className="text-[15px] leading-7 text-slate-300"><Lead item={item} /></p>
                </li>
              ))}
            </ol>
          );
        }
        if (group.kind === "check") {
          return (
            <ul key={gi} className="space-y-3">
              {group.items.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <span aria-hidden className="mt-1.5 h-4 w-4 shrink-0 rounded border border-emerald-400/50 bg-emerald-500/10" />
                  <p className="text-[15px] leading-7 text-slate-300"><Lead item={item} /></p>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <ul key={gi} className="space-y-3">
            {group.items.map((item, i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                <p className="text-[15px] leading-7 text-slate-300"><Lead item={item} /></p>
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

const SLIM_SCROLL = "[scrollbar-width:thin] [scrollbar-color:rgba(148,163,184,0.25)_transparent]";

export function DocArticle({ article, groups, prev, next }: { article: DocArticleView; groups: SidebarGroup[]; prev: NavLink; next: NavLink }) {
  const updated = new Date(article.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const hasTip = Boolean(article.tipTitle || article.tipText);
  const video = getVideoEmbed(article.videoUrl);

  const toc: TocItem[] = [
    ...(video ? [{ id: "video", label: "Video tutorial" }] : []),
    ...article.steps.map((step, index) => ({ id: `step-${index + 1}`, label: step.title })),
    ...(article.bestPractices.length ? [{ id: "best-practices", label: "Best practices" }] : []),
  ];
  const showToc = toc.length >= 2;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <div className={`mx-auto grid max-w-none px-4 lg:px-12 gap-x-10 gap-y-6 pb-16 pt-32 lg:grid-cols-[280px_minmax(0,1fr)] ${showToc ? "xl:grid-cols-[280px_minmax(0,1fr)_200px]" : ""}`}>
        <aside className="hidden lg:block">
          <div className={`sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto pr-3 ${SLIM_SCROLL}`}>
            <DocsSidebar groups={groups} activeSlug={article.slug} />
          </div>
        </aside>

        <details className="rounded-xl border border-white/10 bg-slate-900/60 p-4 lg:hidden">
          <summary className="cursor-pointer text-sm font-semibold text-white">Browse articles</summary>
          <div className="mt-4">
            <DocsSidebar groups={groups} activeSlug={article.slug} />
          </div>
        </details>

        <article className="[overflow-wrap:anywhere] min-w-0 w-full max-w-[960px]">
          <div className="text-sm text-slate-500">
            <Link href="/knowledge-base" className="hover:text-cyan-200">Knowledge Base</Link>
            <span className="mx-2">/</span>
            <span className="text-slate-300">{article.category}</span>
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-[2.5rem] sm:leading-tight">{article.title}</h1>
          {article.summary ? <p className="mt-3 text-base leading-7 text-slate-400">{article.summary}</p> : null}

          <p className="mt-4 text-xs text-slate-500">
            {article.readMinutes} min read{video ? " · Includes video" : ""} · Updated {updated}
          </p>

          {article.intro ? <p className="mt-8 whitespace-pre-line text-base leading-7 text-slate-300">{article.intro}</p> : null}

          {video ? (
            <section id="video" className="mt-8 scroll-mt-32">
              {video.kind === "file" ? (
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-xl shadow-black/30">
                  <video controls preload="metadata" playsInline className="aspect-video w-full bg-black" src={video.src} />
                </div>
              ) : video.kind === "iframe" ? (
                <div className="aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black shadow-xl shadow-black/30">
                  <iframe src={video.src} title={`Video tutorial: ${article.title}`} loading="lazy" allowFullScreen className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen" />
                </div>
              ) : (
                <a href={video.src} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-5 py-3 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/20">
                  Watch the video tutorial ↗
                </a>
              )}
            </section>
          ) : null}

          <div className="mt-12 space-y-12">
            {article.steps.map((step, index) => (
              <section key={`${step.title}-${index}`} id={`step-${index + 1}`} className="scroll-mt-32 border-t border-white/10 pt-8">
                <div className="flex items-center gap-4">
                  <span className="font-mono text-sm text-cyan-300">{String(index + 1).padStart(2, "0")}</span>
                  <h2 className="text-xl font-semibold leading-7 text-white">{step.title}</h2>
                </div>

                {step.intro ? <p className="mt-4 whitespace-pre-line text-[15px] leading-7 text-slate-300">{step.intro}</p> : null}
                {step.items.length ? <Items items={step.items} /> : null}

                {step.image ? (
                  <figure className="mt-6">
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-950 shadow-xl shadow-black/30">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={step.image} alt={step.caption || step.title} loading="lazy" className="block h-auto w-full" />
                    </div>
                    {step.caption ? <figcaption className="mt-3 text-center text-xs text-slate-500">{step.caption}</figcaption> : null}
                  </figure>
                ) : null}
              </section>
            ))}
          </div>

          {hasTip ? (
            <aside className="mt-8 flex gap-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-6">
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
            <section id="best-practices" className="mt-12 scroll-mt-32">
              <h2 className="text-2xl font-semibold text-white">Best practices</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {article.bestPractices.map((item, index) => (
                  <div key={`${item.label}-${index}`} className="rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-5">
                    <div className="font-semibold text-emerald-200">{item.label}</div>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{item.text}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <nav className="mt-14 grid gap-4 border-t border-white/10 pt-8 sm:grid-cols-2" aria-label="Previous and next guide">
            {prev ? (
              <Link href={`/knowledge-base/${prev.slug}`} className="rounded-xl border border-white/10 p-4 transition hover:border-cyan-400/40">
                <div className="text-xs text-slate-500">← Previous</div>
                <div className="mt-1 font-medium text-white">{prev.title}</div>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/knowledge-base/${next.slug}`} className="rounded-xl border border-white/10 p-4 text-right transition hover:border-cyan-400/40">
                <div className="text-xs text-slate-500">Next →</div>
                <div className="mt-1 font-medium text-white">{next.title}</div>
              </Link>
            ) : null}
          </nav>
        </article>

        {showToc ? (
          <aside className="hidden xl:block">
            <div className={`sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto ${SLIM_SCROLL}`}>
              <DocsToc items={toc} />
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
