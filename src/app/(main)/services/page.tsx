import { CustomContent } from "@/features/cms/custom-content";
import type { Metadata } from "next";
import { prisma } from "@/infrastructure/database/prisma";
import LegacyServicesPage from "./../legacy-routes/services";

async function loadPage() { return prisma.page.findFirst({ where: { slug: "services", status: "PUBLISHED", deletedAt: null }, include: { seo: true, blocks: { where: { deletedAt: null }, orderBy: { order: "asc" } } } }); }
export async function generateMetadata(): Promise<Metadata> { const page = await loadPage(); return { title: page?.seo?.title ?? "Services", description: page?.seo?.description ?? undefined }; }
export default async function ServicesPage() {
    const page = await loadPage(); return <><LegacyServicesPage /><CustomContent blocks={page?.blocks} /></>;
}
