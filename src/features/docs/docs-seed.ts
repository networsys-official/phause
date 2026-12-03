import type { Prisma, PrismaClient } from "@prisma/client";
import { DOCS_SEED } from "./docs-content";

type DocDb = Pick<PrismaClient, "docArticle">;

// First-version articles. They are retired (soft-deleted) because the Customer User Guide replaces them.
const RETIRED_SLUGS = [
  "create-a-phishing-email-template",
  "create-and-launch-a-campaign",
  "monitor-tracking-events",
  "generate-a-campaign-report",
];

/**
 * Inserts the default docs. Safe to run on every deploy: an article that already exists
 * (even if it was edited or deleted in the CMS) is never overwritten or re-created.
 */
export async function ensureDocArticles(db: DocDb) {
  await db.docArticle.updateMany({
    where: { slug: { in: RETIRED_SLUGS }, deletedAt: null },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });

  let created = 0;
  for (const article of DOCS_SEED) {
    const existing = await db.docArticle.findUnique({ where: { slug: article.slug }, select: { id: true } });
    if (existing) continue;

    await db.docArticle.create({
      data: {
        slug: article.slug,
        title: article.title,
        category: article.category,
        summary: article.summary,
        intro: article.intro,
        steps: article.steps as unknown as Prisma.InputJsonValue,
        bestPractices: article.bestPractices as unknown as Prisma.InputJsonValue,
        tipTitle: article.tipTitle || null,
        tipText: article.tipText || null,
        videoUrl: article.videoUrl || null,
        readMinutes: article.readMinutes,
        position: article.position,
        status: "PUBLISHED",
        publishedAt: new Date(),
        version: 1,
      },
    });
    created += 1;
  }
  return created;
}
