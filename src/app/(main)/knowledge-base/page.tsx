import type { Metadata } from "next";
import { DocsBrowser, type DocCard } from "@/components/docs/docs-browser";
import { listPublishedDocs } from "@/features/docs/docs-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Knowledge Base",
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
      <header className="border-b border-white/10 pb-8 pt-32">
        <div className="mx-auto max-w-none px-4 lg:px-12 text-left">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Knowledge Base</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Guides for building templates, running simulation campaigns and turning results into risk insights.</p>
        </div>
      </header>
      <section className="mx-auto max-w-none px-4 lg:px-12 py-8">
        <DocsBrowser cards={cards} />
      </section>
    </main>
  );
}
