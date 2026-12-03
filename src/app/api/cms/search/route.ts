import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/infrastructure/database/prisma";

export type SearchHit = { group: string; title: string; path: string; href: string };

const LIMIT = 5;

const focusLink = (base: string, ...terms: string[]) =>
  `${base}?${terms.filter(Boolean).map((t) => `focus=${encodeURIComponent(t)}`).join("&")}`;

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ success: true, hits: [] });

  const has = { contains: q, mode: "insensitive" as const };
  const live = { deletedAt: null };
  const base = { take: LIMIT };

  try {
    const [pages, posts, docs, faqs, media, forms] = await Promise.all([
      prisma.page.findMany({ ...base, where: { ...live, OR: [{ title: has }, { slug: has }] }, select: { title: true, slug: true }, orderBy: { title: "asc" } }),
      prisma.post.findMany({ ...base, where: { ...live, OR: [{ title: has }, { slug: has }] }, select: { title: true, slug: true }, orderBy: { title: "asc" } }),
      prisma.docArticle.findMany({ ...base, where: { ...live, OR: [{ title: has }, { slug: has }] }, select: { title: true, slug: true }, orderBy: { title: "asc" } }),
      prisma.faq.findMany({ ...base, where: { ...live, OR: [{ question: has }, { slug: has }] }, select: { question: true, slug: true }, orderBy: { question: "asc" } }),
      prisma.media.findMany({ ...base, where: { ...live, OR: [{ title: has }, { filename: has }, { slug: has }] }, select: { title: true, filename: true }, orderBy: { title: "asc" } }),
      prisma.form.findMany({ ...base, where: { ...live, OR: [{ name: has }, { slug: has }] }, select: { name: true, slug: true }, orderBy: { name: "asc" } }),
    ]);

    const hits: SearchHit[] = [
      ...pages.map((p) => ({ group: "Pages", title: p.title, path: p.slug === "home" ? "/" : `/${p.slug}`, href: focusLink("/studio/pages", p.title) })),
      ...posts.map((p) => ({ group: "Blog", title: p.title, path: `/blog/${p.slug}`, href: focusLink("/studio/blog", p.title) })),
      ...docs.map((d) => ({ group: "Knowledge Base", title: d.title, path: `/knowledge-base/${d.slug}`, href: focusLink("/studio/docs", d.title) })),
      ...faqs.map((f) => ({ group: "FAQs", title: f.question, path: f.slug, href: focusLink("/studio/faqs", f.question) })),
      ...media.map((m) => ({ group: "Media", title: m.title, path: m.filename, href: focusLink("/studio/media", m.title, m.filename) })),
      ...forms.map((f) => ({ group: "Forms", title: f.name, path: f.slug, href: focusLink("/studio/forms", f.name) })),
    ];
    return NextResponse.json({ success: true, hits });
  } catch {
    return NextResponse.json({ success: false, message: "Search failed." }, { status: 500 });
  }
}
