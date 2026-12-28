import type { Metadata } from "next";
import { prisma } from "@/infrastructure/database/prisma";
import LegacyHomePage from "./legacy-routes/home";

async function loadPage() {
  return prisma.page.findFirst({
    where: { slug: "home", status: "PUBLISHED", deletedAt: null },
    include: { seo: true, blocks: { where: { deletedAt: null }, orderBy: { order: "asc" } } },
  });
}

export async function generateMetadata(): Promise<Metadata> {
  const [page, entry] = await Promise.all([
    loadPage(),
    prisma.seo.findFirst({ where: { slug: "home", status: "PUBLISHED", deletedAt: null } }),
  ]);
  return {
    title: page?.seo?.title || entry?.title || page?.title,
    description: page?.seo?.description || entry?.description || undefined,
  };
}

export default async function HomePage() {
  const page = await loadPage();
  return <LegacyHomePage blocks={page?.blocks ?? []} />;
}
