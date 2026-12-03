import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { revalidateCmsState } from "@/features/cms/cms-revalidation";
import { requireCmsWriteAccess } from "@/features/cms/cms-write-access";
import { isSystemPageSlug } from "@/features/cms/page-menu-service";
import { SEO_FIELDS, validateSeoValues, type SeoField } from "@/features/seo/seo-rules";
import { prisma } from "@/infrastructure/database/prisma";

const fail = (message: string, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ success: false, message, ...extra }, { status });

const httpError = (message: string, status: number) => Object.assign(new Error(message), { status });
const text = z.string().nullable().optional();

const bodySchema = z.object({
  id: z.string().min(1, "SEO entry id is required."),
  version: z.number().int().nonnegative().optional(),
  title: text,
  description: text,
  keywords: text,
  canonical: text,
  robots: text,
  ogTitle: text,
  ogDescription: text,
  ogImage: text,
  twitterCard: text,
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return fail("Unauthorized.", 401);
  const entries = await prisma.seo.findMany({ where: { deletedAt: null }, orderBy: { slug: "asc" } });
  return NextResponse.json({ success: true, entries });
}

export async function PUT(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;
  const session = await auth();
  if (!["ADMIN", "SUPER_ADMIN", "EDITOR"].includes(String(session?.user?.role ?? ""))) {
    return fail("You do not have permission to change SEO settings.", 403);
  }
  const actor = session?.user?.id ?? null;

  try {
    const parsed = bodySchema.parse(await request.json().catch(() => null));

    const errors = validateSeoValues(parsed);
    const firstError = Object.values(errors)[0];
    if (firstError) return fail(firstError, 400, { errors });

    // Only fields that were sent are changed. Empty text clears the field.
    const data: Partial<Record<SeoField, string | null>> = {};
    for (const field of SEO_FIELDS) {
      const value = parsed[field];
      if (value !== undefined) data[field] = value === null ? null : value.trim() || null;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.seo.findFirst({ where: { id: parsed.id, deletedAt: null } });
      if (!existing) throw httpError("SEO entry not found.", 404);
      if (parsed.version !== undefined && parsed.version !== existing.version) {
        throw httpError("This entry changed in another tab. Refresh and try again.", 409);
      }

      const saved = await tx.seo.update({ where: { id: existing.id }, data: { ...data, version: { increment: 1 } } });
      await tx.auditLog.create({
        data: {
          entityType: "Seo",
          entityId: existing.id,
          action: "UPDATE",
          metadata: { slug: existing.slug, fields: Object.keys(data), actor },
        },
      });
      return saved;
    });

    revalidateCmsState(updated.slug);
    return NextResponse.json({ success: true, entry: updated });
  } catch (error) {
    if (error instanceof z.ZodError) return fail(error.issues[0]?.message ?? "Invalid SEO data.", 400);
    const status = error && typeof error === "object" && "status" in error ? Number(error.status) : 500;
    return fail(error instanceof Error ? error.message : "SEO save failed.", status, status === 409 ? { code: "VERSION_CONFLICT" } : {});
  }
}

/** Archives an SEO entry that belongs to no page or post. Entries in use are refused. */
export async function DELETE(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;
  const session = await auth();
  if (!["ADMIN", "SUPER_ADMIN"].includes(String(session?.user?.role ?? ""))) return fail("Only an administrator can archive SEO entries.", 403);
  const actor = session?.user?.id ?? null;

  try {
    const body = (await request.json().catch(() => ({}))) as { id?: unknown };
    const id = String(body.id ?? "").trim();
    if (!id) return fail("SEO entry id is required.", 400);

    const entry = await prisma.seo.findFirst({
      where: { id, deletedAt: null },
      include: { page: { select: { id: true, deletedAt: true } }, post: { select: { id: true } } },
    });
    if (!entry) return fail("SEO entry not found.", 404);
    if ((entry.page && !entry.page.deletedAt) || entry.post) return fail("This entry is used by a page or post and cannot be archived.", 400);
    if (isSystemPageSlug(entry.slug)) return fail("System page SEO cannot be archived.", 400);

    await prisma.$transaction(async (tx) => {
      await tx.seo.update({ where: { id: entry.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
      await tx.auditLog.create({
        data: { entityType: "Seo", entityId: entry.id, action: "DELETE", metadata: { slug: entry.slug, actor } },
      });
    });

    revalidateCmsState(entry.slug);
    return NextResponse.json({ success: true, id: entry.id });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Archive failed.", 500);
  }
}
