import { auth } from "@/auth";
import { CmsShell } from "@/components/cms/admin-shell";
import { PagesManager, type PageRow } from "@/components/cms/pages-manager";
import { isSystemPageSlug } from "@/features/cms/page-menu-service";
import { prisma } from "@/infrastructure/database/prisma";

export const dynamic = "force-dynamic";

export default async function CmsPagesPage() {
  const [session, pages] = await Promise.all([
    auth(),
    prisma.page.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "asc" },
      include: {
        navigationItems: { where: { deletedAt: null }, select: { id: true } },
        footerLinks: { where: { deletedAt: null }, select: { id: true } },
      },
    }),
  ]);

  const rows: PageRow[] = pages.map((page) => ({
    id: page.id,
    slug: page.slug,
    title: page.title,
    status: page.status,
    version: page.version,
    updatedAt: page.updatedAt.toISOString(),
    inHeader: page.navigationItems.length > 0,
    inFooter: page.footerLinks.length > 0,
    isSystem: isSystemPageSlug(page.slug),
  }));

  return (
    <CmsShell title="Pages" description="Manage page content and publish state across the site.">
      <PagesManager initialRows={rows} canManage={["ADMIN", "SUPER_ADMIN"].includes(String(session?.user?.role ?? ""))} />
    </CmsShell>
  );
}
