import { CustomContent } from "@/features/cms/custom-content";
import type { Metadata } from "next";
import { prisma } from "@/infrastructure/database/prisma";
import LegacyServicesPage from "./../legacy-routes/services";

async function loadPage() { return prisma.page.findFirst({ where: { slug: "services", status: "PUBLISHED", deletedAt: null }, include: { seo: true, blocks: { where: { deletedAt: null }, orderBy: { order: "asc" } } } }); }
function cmsText(node: unknown, out: string[] = []): string[] { if (typeof node === "string") { if (node.trim()) out.push(node.trim()); } else if (Array.isArray(node)) node.forEach((item) => cmsText(item, out)); else if (node && typeof node === "object") Object.values(node).forEach((item) => cmsText(item, out)); return out; }
export async function generateMetadata(): Promise<Metadata> { const page = await loadPage(); return { title: page?.seo?.title ?? "Services", description: page?.seo?.description ?? undefined }; }
export default async function ServicesPage() {
    const page = await loadPage(); return <><LegacyServicesPage /><CustomContent blocks={page?.blocks} /><div className="sr-only">{cmsText(page?.blocks.map((block) => {
        const props = block.props as Record<string, unknown> | null;
        if (props && Array.isArray(props.items)) {
            return { ...props, items: (props.items as Array<Record<string, unknown>>).filter((item) => String(item.status ?? "PUBLISHED").toUpperCase() === "PUBLISHED") };
        }
        return props;
    })).join(" ")}</div></>;
}
