import type { Metadata } from "next";
import { DocsBrowser, type DocCard } from "@/components/docs/docs-browser";
import { listPublishedDocs } from "@/features/docs/docs-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Documentation",
  description: "Step-by-step guides for running phishing simulations, templates, campaigns, tracking and reports in Phause.",
};

export default async function DocsPage() {
  const articles = await listPublishedDocs();
  const cards: DocCard[] = articles.map((article) => ({
    slug: article.slug,
    title: article.title,
    category: article.category,
    summary: article.summary,
    readMinutes: article.readMinutes,
    stepCount: article.steps.length,
    keywords: article.steps.flatMap((step) => [step.title, ...step.items.map((item) => item.label)]).join(" "),
  }));
  const totalSteps = articles.reduce((sum, article) => sum + article.steps.length, 0);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-200">
      <section className="border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.12),transparent_60%)]">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:py-20">
          <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-200">Phause documentation</span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl">Learn Phause, step by step</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-400">
            Practical guides for building templates, launching simulation campaigns, monitoring activity and turning results into risk insights.
          </p>
          <div className="mt-6 text-sm text-slate-500">
            {articles.length} guides · {totalSteps} illustrated steps
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-12">
        <DocsBrowser cards={cards} />
      </section>
    </main>
  );
}
