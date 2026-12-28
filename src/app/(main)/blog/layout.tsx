import type { Metadata } from "next";
import { prisma } from "@/infrastructure/database/prisma";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await prisma.seo.findFirst({ where: { slug: "blog", status: "PUBLISHED", deletedAt: null } });
  return { title: seo?.title ?? "Phause Resources", description: seo?.description ?? undefined };
}

export default async function BlogLayout({ children }: Readonly<{ children: React.ReactNode }>) {

  return (
    <>
      {children}
    </>
  );
}
