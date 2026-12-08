import Link from "next/link";

export type SidebarGroup = { category: string; articles: { slug: string; title: string }[] };

export function DocsSidebar({ groups, activeSlug }: { groups: SidebarGroup[]; activeSlug?: string }) {
  return (
    <nav aria-label="Knowledge Base" className="space-y-1">
      <Link href="/knowledge-base" className="mb-4 flex items-center gap-2 text-sm font-semibold text-white hover:text-cyan-200">
        <span aria-hidden>←</span> All articles
      </Link>
      {groups.map((group) => {
        const hasActive = group.articles.some((article) => article.slug === activeSlug);
        return (
          <details key={group.category} open={hasActive || undefined} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:bg-white/5 hover:text-white [&::-webkit-details-marker]:hidden">
              <span className="truncate">{group.category}</span>
              <span className="ml-2 flex items-center gap-2 text-slate-600">
                <span className="text-[10px] font-normal">{group.articles.length}</span>
                <span aria-hidden className="transition group-open:rotate-90">›</span>
              </span>
            </summary>
            <ul className="mb-2 ml-2 mt-1 space-y-0.5 border-l border-white/10">
              {group.articles.map((article) => {
                const active = article.slug === activeSlug;
                return (
                  <li key={article.slug}>
                    <Link
                      href={`/knowledge-base/${article.slug}`}
                      title={article.title}
                      aria-current={active ? "page" : undefined}
                      className={`-ml-px block border-l py-1.5 pl-4 pr-2 text-sm leading-5 transition ${active ? "border-cyan-400 bg-cyan-500/5 font-medium text-cyan-200" : "border-transparent text-slate-400 hover:border-white/30 hover:text-white"}`}
                    >
                      {article.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </nav>
  );
}
