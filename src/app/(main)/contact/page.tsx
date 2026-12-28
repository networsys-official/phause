import { CustomContent } from "@/features/cms/custom-content";
import type { Metadata } from "next";
import { prisma } from "@/infrastructure/database/prisma";
import LegacyContactPage from "./../legacy-routes/contact";

async function loadPage() {
  return prisma.page.findFirst({
    where: { slug: "contact", status: "PUBLISHED", deletedAt: null },
    include: {
      seo: true,
      blocks: { where: { deletedAt: null }, orderBy: { order: "asc" } },
    },
  });
}
export async function generateMetadata(): Promise<Metadata> {
  const page = await loadPage();
  return {
    title: page?.seo?.title ?? "Contact",
    description: page?.seo?.description ?? undefined,
  };
}
export default async function ContactPage() {
  const page = await loadPage();
  return (
    <>
      <LegacyContactPage /><CustomContent blocks={page?.blocks} />
    </>
  );
}
