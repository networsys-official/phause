import { prisma } from "@/infrastructure/database/prisma";
import { NavigationEditor } from "@/components/cms/content-editors";
import { CmsShell } from "@/components/cms/admin-shell";
import { defaultNavigationSeed } from "@/features/cms/seed-defaults";

export const dynamic = "force-dynamic";

export default async function CmsNavigationPage() {
  const navigation = await prisma.navigation.findFirst({
    where: { key: "main", deletedAt: null },
    include: { items: { where: { deletedAt: null }, orderBy: { position: "asc" }, include: { page: true } } },
  });
  const visibleItems = navigation?.items.filter((item) => !item.page?.deletedAt) ?? [];
  const visibleItemIds = new Set(visibleItems.map((item) => item.id));

  const value = navigation
    ? {
        key: navigation.key,
        label: navigation.label,
        items: visibleItems.map((item) => ({
          id: item.id,
          parentId: item.parentId && visibleItemIds.has(item.parentId) ? item.parentId : null,
          pageId: item.pageId,
          pageTitle: item.page?.title ?? null,
          label: item.label,
          href: item.href,
          position: item.position,
        })),
      }
    : {
        key: "main",
        label: "Main navigation",
        items: defaultNavigationSeed.items.map((item) => ({
          id: item.key,
          parentId: item.parentKey ? defaultNavigationSeed.items.find((candidate) => candidate.key === item.parentKey)?.key ?? null : null,
          pageId: null,
          pageTitle: null,
          label: item.label,
          href: item.href,
          position: item.position,
        })),
      };

  return (
    <CmsShell title="Navigation" description="Edit menu labels, links, order, and dropdown grouping for the public navbar.">
      <NavigationEditor navigation={value} />
    </CmsShell>
  );
}
