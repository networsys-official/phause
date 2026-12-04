import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { revalidateCmsState } from "@/features/cms/cms-revalidation";
import { requireCmsWriteAccess } from "@/features/cms/cms-write-access";
import { prisma } from "@/infrastructure/database/prisma";

const fail = (message: string, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ success: false, message, ...extra }, { status });

const httpError = (message: string, status: number) => Object.assign(new Error(message), { status });

const bodySchema = z.object({
  id: z.string().min(1, "Page id is required."),
  status: z.enum(["PUBLISHED", "DRAFT"]),
  version: z.number().int().nonnegative().optional(),
});

/** Publishes or unpublishes a page, and keeps its menu and footer links in step. */
export async function POST(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;

  const session = await auth();
  if (!["ADMIN", "SUPER_ADMIN"].includes(String(session?.user?.role ?? ""))) {
    return fail("You do not have permission to change pages.", 403);
  }
  const actor = session?.user?.id ?? null;

  try {
    const parsed = bodySchema.parse(await request.json().catch(() => null));

    const page = await prisma.$transaction(async (tx) => {
      const existing = await tx.page.findFirst({ where: { id: parsed.id, deletedAt: null } });
      if (!existing) throw httpError("Page not found.", 404);
      if (parsed.version !== undefined && parsed.version !== existing.version) {
        throw httpError("This page changed in another tab. Refresh and try again.", 409);
      }
      if (existing.slug === "home" && parsed.status !== "PUBLISHED") {
        throw httpError("The home page must stay published.", 400);
      }

      const updated = await tx.page.update({
        where: { id: existing.id },
        data: {
          status: parsed.status,
          publishedAt: parsed.status === "PUBLISHED" ? new Date() : existing.publishedAt,
          version: { increment: 1 },
        },
      });
      await tx.navigationItem.updateMany({ where: { pageId: existing.id, deletedAt: null }, data: { status: parsed.status } });
      await tx.footerLink.updateMany({ where: { pageId: existing.id, deletedAt: null }, data: { status: parsed.status } });
      await tx.auditLog.create({
        data: {
          entityType: "Page",
          entityId: existing.id,
          action: parsed.status === "PUBLISHED" ? "PUBLISH" : "UPDATE",
          metadata: { slug: existing.slug, from: existing.status, to: parsed.status, actor },
          pageId: existing.id,
        },
      });
      return updated;
    });

    revalidateCmsState(page.slug);
    return NextResponse.json({ success: true, page: { id: page.id, slug: page.slug, status: page.status, version: page.version } });
  } catch (error) {
    if (error instanceof z.ZodError) return fail(error.issues[0]?.message ?? "Invalid request.", 400);
    const status = error && typeof error === "object" && "status" in error ? Number(error.status) : 500;
    return fail(error instanceof Error ? error.message : "Status change failed.", status, status === 409 ? { code: "VERSION_CONFLICT" } : {});
  }
}
