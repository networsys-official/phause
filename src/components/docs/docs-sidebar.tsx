import Link from "next/link";

export type SidebarGroup = { category: string; articles: { slug: string; title: string }[] };

export function DocsSidebar({ groups, activeSlug }: { groups: SidebarGroup[]; activeSlug?: string }) {
  return (
    <nav aria-label="Knowledge Base" className="space-y-6">
      <Link href="/knowledge-base" className="flex items-center gap-2 text-sm font-semibold text-white hover:text-cyan-200">
        <span aria-hidden>←</span> All articles
      </Link>
      {groups.map((group) => (
        <div key={group.category}>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{group.category}</div>
          <ul className="space-y-1 border-l border-white/10">
            {group.articles.map((article) => {
              const active = article.slug === activeSlug;
              return (
                <li key={article.slug}>
                  <Link
                    href={`/knowledge-base/${article.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={`-ml-px block border-l py-1.5 pl-4 pr-2 text-sm leading-5 transition ${
                      active ? "border-cyan-400 font-medium text-cyan-200" : "border-transparent text-slate-400 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    {article.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
