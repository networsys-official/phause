import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/infrastructure/database/prisma";
import { requireCmsWriteAccess } from "@/features/cms/cms-write-access";
import { revalidateCmsState } from "@/features/cms/cms-revalidation";
import { hasCmsRequestAccess } from "@/lib/cms-access";
import { seedDocsIfEmpty, toDocView } from "@/features/docs/docs-service";
import { parseArticleInput } from "@/features/docs/docs-types";

function fail(error: unknown, fallback: string) {
  return NextResponse.json({ success: false, message: error instanceof Error ? error.message : fallback }, { status: 400 });
}

export async function GET(request: NextRequest) {
  try {
    await seedDocsIfEmpty();
    const all = new URL(request.url).searchParams.get("scope") === "cms" && hasCmsRequestAccess(request.headers);
    const rows = await prisma.docArticle.findMany({
      where: all ? { deletedAt: null } : { status: "PUBLISHED", deletedAt: null },
      orderBy: [{ position: "asc" }, { title: "asc" }],
    });
    return NextResponse.json({ success: true, items: rows.map(toDocView) });
  } catch (error) {
    return NextResponse.json({ success: false, items: [], message: error instanceof Error ? error.message : "Unable to load docs" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;

  try {
    const input = parseArticleInput(await request.json());
    const clash = await prisma.docArticle.findUnique({ where: { slug: input.slug }, select: { id: true } });
    if (clash) throw new Error("An article with this slug already exists (it may have been deleted earlier). Change the slug.");

    const created = await prisma.docArticle.create({
      data: {
        slug: input.slug,
        title: input.title,
        category: input.category,
        summary: input.summary,
        intro: input.intro,
        steps: input.steps as unknown as Prisma.InputJsonValue,
        bestPractices: input.bestPractices as unknown as Prisma.InputJsonValue,
        tipTitle: input.tipTitle || null,
        tipText: input.tipText || null,
        videoUrl: input.videoUrl || null,
        readMinutes: input.readMinutes,
        position: input.position,
        status: input.status,
        publishedAt: input.status === "PUBLISHED" ? new Date() : null,
        version: 1,
      },
    });
    revalidateCmsState();
    return NextResponse.json({ success: true, item: toDocView(created), message: "Article created" });
  } catch (error) {
    return fail(error, "Unable to create article");
  }
}

export async function PUT(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;

  try {
    const input = parseArticleInput(await request.json());
    if (!input.id) throw new Error("Article id is required.");

    const existing = await prisma.docArticle.findFirst({ where: { id: input.id, deletedAt: null } });
    if (!existing) throw new Error("Article not found.");

    const clash = await prisma.docArticle.findFirst({ where: { slug: input.slug, id: { not: input.id } }, select: { id: true } });
    if (clash) throw new Error("Another article already uses this slug. Change the slug.");

    const updated = await prisma.docArticle.update({
      where: { id: input.id },
      data: {
        slug: input.slug,
        title: input.title,
        category: input.category,
        summary: input.summary,
        intro: input.intro,
        steps: input.steps as unknown as Prisma.InputJsonValue,
        bestPractices: input.bestPractices as unknown as Prisma.InputJsonValue,
        tipTitle: input.tipTitle || null,
        tipText: input.tipText || null,
        videoUrl: input.videoUrl || null,
        readMinutes: input.readMinutes,
        position: input.position,
        status: input.status,
        publishedAt: input.status === "PUBLISHED" ? existing.publishedAt ?? new Date() : null,
        version: { increment: 1 },
      },
    });
    revalidateCmsState();
    return NextResponse.json({ success: true, item: toDocView(updated), message: "Article saved" });
  } catch (error) {
    return fail(error, "Unable to save article");
  }
}

export async function DELETE(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;

  try {
    const payload = (await request.json()) as { id?: unknown };
    const id = String(payload.id ?? "").trim();
    if (!id) throw new Error("Article id is required.");

    // Soft delete, so the seeder never brings a deleted default article back.
    await prisma.docArticle.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
    revalidateCmsState();
    return NextResponse.json({ success: true });
  } catch (error) {
    return fail(error, "Unable to delete article");
  }
}
