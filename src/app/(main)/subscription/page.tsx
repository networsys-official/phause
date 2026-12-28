import type { Metadata } from "next";
import { prisma } from "@/infrastructure/database/prisma";
import LegacySubscriptionPage from "./../legacy-routes/subscription";
async function loadPage() { return prisma.page.findFirst({ where: { slug: "subscription", status: "PUBLISHED", deletedAt: null }, include: { seo: true, blocks: { where: { deletedAt: null }, orderBy: { order: "asc" } } } }); }
export async function generateMetadata(): Promise<Metadata> { const page = await loadPage(); return { title: page?.seo?.title ?? page?.title ?? "Subscription", description: page?.seo?.description ?? undefined }; }
export default async function SubscriptionPage() { const page = await loadPage(); return <><LegacySubscriptionPage /></>; }
