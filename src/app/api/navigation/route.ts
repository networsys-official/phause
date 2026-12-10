import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { revalidateCmsState } from "@/features/cms/cms-revalidation";
import { requireCmsWriteAccess } from "@/features/cms/cms-write-access";
import { normalizeNavigationItems, slugToHref } from "@/features/cms/cms-service";
import { getNavigationConfig } from "@/features/cms/content-service";
import { prisma } from "@/infrastructure/database/prisma";
import { logger } from "@/shared/lib/logger";
import { checkRateLimit } from "@/shared/lib/rate-limit";

const fail = (message: string, status: number) => NextResponse.json({ success: false, message }, { status });

function isValidHref(href: string) {
  return (
    /^\/(?!\/)\S*$/.test(href) ||
    /^#\S+$/.test(href) ||
    /^https?:\/\/\S+$/i.test(href) ||
    /^mailto:\S+$/i.test(href) ||
    /^tel:\S+$/i.test(href)
  );
}

export async function GET() {
  const navigation = await getNavigationConfig();
  return NextResponse.json({ success: true, navigation });
}

export async function PUT(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;

  const session = await auth();
  if (!["ADMIN", "SUPER_ADMIN"].includes(String(session?.user?.role ?? ""))) {
    return fail("Only an administrator can change the menu.", 403);
  }
  const actor = session?.user?.id ?? null;

  const key = request.headers.get("x-forwarded-for") ?? "global";
  if (!checkRateLimit(`navigation:${key}`, 60, 60_000).allowed) return fail("Rate limit exceeded.", 429);

  try {
    const payload = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!payload || typeof payload !== "object") return fail("Invalid request.", 400);

    const navKey = String(payload.key ?? "main");
    const navLabel = String(payload.label ?? "Main navigation");
    const items = normalizeNavigationItems((payload.items ?? []) as Parameters<typeof normalizeNavigationItems>[0]);
    const removedIds: string[] = Array.isArray(payload.removedIds) ? payload.removedIds.map((value: unknown) => String(value)) : [];

    if (items.length > 50) return fail("A menu can have at most 50 items.", 400);
    for (const item of items) {
      const text = String(item.label ?? "").trim();
      if (text.length < 1 || text.length > 120) return fail("Each menu label must be 1 to 120 characters.", 400);
      if (!item.pageId && !isValidHref(String(item.href ?? "").trim())) {
        return fail(`"${text}" needs a link that starts with /, https://, mailto: or tel:.`, 400);
      }
    }
    const itemsById = new Map<string, (typeof items)[number]>();
    for (const item of items) {
      if (item.id) itemsById.set(item.id, item);
    }
    for (const item of items) {
      if (!item.parentId) continue;
      const parent = itemsById.get(item.parentId);
      if (!parent || parent.id === item.id || parent.parentId) {
        return fail(`"${item.label}" must be nested under a top-level menu item.`, 400);
      }
    }

    await prisma.$transaction(async (tx) => {
      const record = await tx.navigation.upsert({
        where: { key: navKey },
        update: { label: navLabel, href: "/", position: 0, version: { increment: 1 } },
        create: { key: navKey, label: navLabel, href: "/", position: 0, slug: `${navKey}-navigation`, status: "PUBLISHED", version: 1 },
      });

      if (removedIds.length) {
        await tx.navigationItem.updateMany({
          where: { navigationId: record.id, parentId: { in: removedIds }, deletedAt: null },
          data: { parentId: null },
        });
        await tx.navigationItem.updateMany({ where: { id: { in: removedIds }, navigationId: record.id, deletedAt: null }, data: { deletedAt: new Date() } });
      }

      for (const item of [...items].sort((left, right) => Number(Boolean(left.parentId)) - Number(Boolean(right.parentId)) || left.position - right.position)) {
        const linkedPage = item.pageId ? await tx.page.findUnique({ where: { id: item.pageId } }) : null;
        if (item.pageId && (!linkedPage || linkedPage.deletedAt)) continue;

        const href = linkedPage ? slugToHref(linkedPage.slug) : String(item.href).trim();
        const existingItem = item.pageId
          ? await tx.navigationItem.findFirst({ where: { navigationId: record.id, pageId: item.pageId, deletedAt: null } })
          : item.id
            ? await tx.navigationItem.findFirst({ where: { id: item.id, navigationId: record.id, deletedAt: null } })
            : await tx.navigationItem.findFirst({ where: { navigationId: record.id, href, deletedAt: null } });

        const data = {
          label: item.label,
          href,
          position: item.position,
          status: linkedPage ? linkedPage.status : ("PUBLISHED" as const),
          pageId: linkedPage?.id ?? null,
          parentId: item.parentId ?? null,
        };
        if (existingItem) {
          await tx.navigationItem.update({ where: { id: existingItem.id }, data });
        } else {
          await tx.navigationItem.create({ data: { ...(item.id ? { id: item.id } : {}), navigationId: record.id, ...data } });
        }
      }

      await tx.auditLog.create({
        data: { entityType: "Navigation", entityId: record.id, action: "UPDATE", metadata: { key: navKey, itemCount: items.length, removed: removedIds.length, actor } },
      });
    }, { timeout: 15000 });

    revalidateCmsState();
    logger.info("Navigation updated", { key: navKey, itemCount: items.length });
    return NextResponse.json({ success: true, navigation: { key: navKey, label: navLabel, items } });
  } catch (error) {
    logger.error("Navigation update failed", { error: error instanceof Error ? error.message : "Unknown error" });
    return fail("Navigation update failed.", 500);
  }
}

export const revalidate = 60;
