import type { Metadata } from "next";
import { prisma } from "@/infrastructure/database/prisma";
import LegacyAboutPage from "./../legacy-routes/about";

async function loadPage() {
  return prisma.page.findFirst({
    where: { slug: "about", status: "PUBLISHED", deletedAt: null },
    include: {
      seo: true,
      blocks: { where: { deletedAt: null }, orderBy: { order: "asc" } },
    },
  });
}

export async function generateMetadata(): Promise<Metadata> {
  const page = await loadPage();
  return {
    title: page?.seo?.title || page?.title,
    description: page?.seo?.description ?? undefined,
  };
}

export default async function AboutPage() {
  const [page, testimonials] = await Promise.all([
    loadPage(),
    prisma.testimonial.findMany({ where: { status: "PUBLISHED", deletedAt: null } }),
  ]);
  return <LegacyAboutPage blocks={page?.blocks ?? []} testimonials={testimonials} />;
}
