import type { DocArticle } from "@prisma/client";
import { prisma } from "@/infrastructure/database/prisma";
import { ensureDocArticles } from "./docs-seed";
import { cleanItems, cleanSteps, type DocArticleView } from "./docs-types";

export function toDocView(row: DocArticle): DocArticleView {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    summary: row.summary ?? "",
    intro: row.intro ?? "",
    steps: cleanSteps(row.steps),
    bestPractices: cleanItems(row.bestPractices),
    tipTitle: row.tipTitle ?? "",
    tipText: row.tipText ?? "",
    videoUrl: row.videoUrl ?? "",
    readMinutes: row.readMinutes,
    position: row.position,
    status: row.status,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Safety net: if the table is empty (fresh database), load the defaults once. */
export async function seedDocsIfEmpty() {
  const count = await prisma.docArticle.count();
  if (count === 0) await ensureDocArticles(prisma);
}

export async function listPublishedDocs() {
  await seedDocsIfEmpty();
  const rows = await prisma.docArticle.findMany({
    where: { status: "PUBLISHED", deletedAt: null },
    orderBy: [{ position: "asc" }, { title: "asc" }],
  });
  return rows.map(toDocView);
}

export async function getPublishedDoc(slug: string) {
  const row = await prisma.docArticle.findFirst({ where: { slug, status: "PUBLISHED", deletedAt: null } });
  return row ? toDocView(row) : null;
}

export function groupDocs<T extends { category: string }>(items: T[]) {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
  return [...groups.entries()].map(([category, articles]) => ({ category, articles }));
}
