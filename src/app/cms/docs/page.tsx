import { DocsEditor } from "@/components/docs/docs-editor";
import { prisma } from "@/infrastructure/database/prisma";
import { seedDocsIfEmpty, toDocView } from "@/features/docs/docs-service";

export const dynamic = "force-dynamic";

export default async function CmsDocsPage() {
  await seedDocsIfEmpty();
  const rows = await prisma.docArticle.findMany({ where: { deletedAt: null }, orderBy: [{ position: "asc" }, { title: "asc" }] });
  return <DocsEditor initial={rows.map(toDocView)} />;
}
