import { DocsEditor } from "@/components/docs/docs-editor";
import { CmsShell } from "@/components/cms/admin-shell";
import { prisma } from "@/infrastructure/database/prisma";
import { seedDocsIfEmpty, toDocView } from "@/features/docs/docs-service";

export const dynamic = "force-dynamic";

export default async function CmsDocsPage() {
  await seedDocsIfEmpty();
  const rows = await prisma.docArticle.findMany({ where: { deletedAt: null }, orderBy: [{ position: "asc" }, { title: "asc" }] });
  return (
    <CmsShell title="Knowledge Base" description="Guides and tutorials shown at /knowledge-base. Only published articles are public.">
      <DocsEditor initial={rows.map(toDocView)} />
    </CmsShell>
  );
}
