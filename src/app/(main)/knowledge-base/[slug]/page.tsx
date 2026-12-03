import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocArticle } from "@/components/docs/doc-article";
import { getPublishedDoc, groupDocs, listPublishedDocs } from "@/features/docs/docs-service";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedDoc(slug);
  return article ? { title: article.title, description: article.summary || undefined } : { title: "Knowledge Base" };
}

export default async function DocArticlePage({ params }: Params) {
  const { slug } = await params;
  const [article, all] = await Promise.all([getPublishedDoc(slug), listPublishedDocs()]);
  if (!article) notFound();

  const index = all.findIndex((item) => item.slug === article.slug);
  const link = (item?: { slug: string; title: string }) => (item ? { slug: item.slug, title: item.title } : null);
  const groups = groupDocs(all).map((group) => ({
    category: group.category,
    articles: group.articles.map((item) => ({ slug: item.slug, title: item.title })),
  }));

  return <DocArticle article={article} groups={groups} prev={link(all[index - 1])} next={link(all[index + 1])} />;
}
