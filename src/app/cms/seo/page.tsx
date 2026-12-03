import { auth } from "@/auth";
import { CmsShell } from "@/components/cms/admin-shell";
import { SeoManager, type SeoRow } from "@/components/cms/seo-manager";
import { prisma } from "@/infrastructure/database/prisma";

export const dynamic = "force-dynamic";

export default async function CmsSeoPage() {
  const [session, entries] = await Promise.all([
    auth(),
    prisma.seo.findMany({
      where: { deletedAt: null },
      orderBy: { slug: "asc" },
      include: {
        page: { select: { title: true, slug: true, deletedAt: true } },
        post: { select: { title: true, slug: true } },
      },
    }),
  ]);
  const role = String(session?.user?.role ?? "");

  const rows: SeoRow[] = entries.map((entry) => {
    const page = entry.page && !entry.page.deletedAt ? entry.page : null;
    const kind = page ? "page" : entry.post ? "post" : "orphan";
    const path = page ? (page.slug === "home" ? "/" : `/${page.slug}`) : entry.post ? `/blog/${entry.post.slug}` : `/${entry.slug}`;
    return {
      id: entry.id,
      slug: entry.slug,
      status: entry.status,
      version: entry.version,
      kind,
      label: page?.title ?? entry.post?.title ?? entry.slug,
      path,
      title: entry.title ?? "",
      description: entry.description ?? "",
      keywords: entry.keywords ?? "",
      canonical: entry.canonical ?? "",
      robots: entry.robots ?? "",
      ogTitle: entry.ogTitle ?? "",
      ogDescription: entry.ogDescription ?? "",
      ogImage: entry.ogImage ?? "",
      twitterCard: entry.twitterCard ?? "",
    };
  });

  return (
    <CmsShell title="SEO" description="Update metadata and canonical details for public pages.">
      <SeoManager initialRows={rows} canEdit={["ADMIN", "SUPER_ADMIN", "EDITOR"].includes(role)} canArchive={["ADMIN", "SUPER_ADMIN"].includes(role)} />
    </CmsShell>
  );
}
