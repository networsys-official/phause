import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireCmsWriteAccess } from "@/features/cms/cms-write-access";
import { revalidateCmsState } from "@/features/cms/cms-revalidation";

import { prisma } from "@/infrastructure/database/prisma";
import { normalizeSlug } from "@/features/cms/cms-service";
import { hasCmsRequestAccess } from "@/lib/cms-access";
import { logger } from "@/shared/lib/logger";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { checkDataUrl } from "@/lib/upload-guard";

// SVG and PDF are left out on purpose: SVG can carry scripts.
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

function canAccess(request: NextRequest) {
  return hasCmsRequestAccess(request.headers);
}

function fail(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

async function uniqueMediaSlug(base: string) {
  const root = base || "media";
  let candidate = root;
  let n = 2;
  while (await prisma.media.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    candidate = `${root}-${n++}`;
  }
  return candidate;
}

function toClient(item: {
  id: string;
  title: string;
  altText: string | null;
  caption: string | null;
  url: string;
  width: number | null;
  height: number | null;
  mimeType: string;
  size: number | null;
  tags: string[] | null;
}) {
  return {
    id: item.id,
    title: item.title,
    altText: item.altText ?? "Phause media asset",
    caption: item.caption ?? item.title,
    url: item.url,
    width: item.width ?? 1200,
    height: item.height ?? 400,
    mimeType: item.mimeType,
    size: item.size ?? 0,
    tags: item.tags ?? ["brand"],
  };
}

export async function GET(request: NextRequest) {
  const key = request.headers.get("x-forwarded-for") ?? "global";
  const rateLimit = checkRateLimit(`media:${key}`, 120, 60_000);

  if (!rateLimit.allowed) {
    return fail("Too many requests. Please wait a moment and try again.", 429);
  }

  try {
    const mediaRecords = await prisma.media.findMany({
      where: { deletedAt: null, mimeType: { startsWith: "image/" } },
      orderBy: { createdAt: "desc" }, // newest first, so new uploads are never cut off
      take: 200,
    });

    const list = mediaRecords.map(toClient);
    // `media` is read by MediaEditor, `items` by the service/FAQ form dropdown.
    return NextResponse.json({ success: true, media: list, items: list });
  } catch (error) {
    logger.error("Media list failed", { error: error instanceof Error ? error.message : "Unknown error" });
    return fail("We couldn't load the media library. Please refresh and try again.", 500);
  }
}

export async function POST(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;

  if (!canAccess(request)) {
    return fail("You do not have permission to upload files.", 401);
  }

  try {
    const payload = await request.json();
    const title = String(payload.title ?? "").trim() || "Untitled media";
    const url = String(payload.url ?? "").trim();
    const mimeType = String(payload.mimeType ?? "").toLowerCase();

    if (!url) return fail("Please choose a file to upload.", 400);

    if (!ALLOWED_TYPES.includes(mimeType)) {
      return fail("This file type is not supported. Please upload a PNG, JPG, WebP or GIF image.", 400);
    }

    const isDataUrl = url.startsWith("data:");
    if (isDataUrl) {
      const declared = url.slice(5, url.indexOf(";")).toLowerCase();
      if (declared !== mimeType) {
        return fail("The file does not match its type. Please choose the image again.", 400);
      }
    } else if (!/^https?:\/\//i.test(url) && !url.startsWith("/")) {
      return fail("That file address is not valid.", 400);
    }

    const size = isDataUrl
      ? Math.floor(((url.length - url.indexOf(",") - 1) * 3) / 4)
      : Number(payload.size ?? 0);
    if (size > MAX_BYTES) return fail("This file is larger than 5 MB. Please choose a smaller image.", 413);

    // Refuse empty or fake image data before anything is saved.
    const contentError = isDataUrl ? checkDataUrl(String(payload.filename ?? title), mimeType, url) : null;
    if (contentError) return fail(contentError, 400);

    // Same file uploaded twice: reuse the existing record instead of failing.
    const checksum = createHash("sha256").update(url).digest("hex");
    const existing = await prisma.media.findUnique({ where: { checksum } });
    if (existing) {
      const media = existing.deletedAt
        ? await prisma.media.update({ where: { id: existing.id }, data: { deletedAt: null, status: "PUBLISHED" } })
        : existing;
      revalidateCmsState();
      return NextResponse.json({ success: true, media, duplicate: true }, { status: 200 });
    }

    const media = await prisma.media.create({
      data: {
        slug: await uniqueMediaSlug(normalizeSlug(title)), // no more overwriting by title
        title,
        filename: String(payload.filename ?? title),
        mimeType,
        url,
        altText: payload.altText ? String(payload.altText) : title,
        caption: payload.caption ? String(payload.caption) : title,
        width: Number.isFinite(Number(payload.width)) && Number(payload.width) > 0 ? Number(payload.width) : null,
        height: Number.isFinite(Number(payload.height)) && Number(payload.height) > 0 ? Number(payload.height) : null,
        size,
        checksum,
        status: "PUBLISHED",
        version: 1,
      },
    });

    logger.info("Media upload processed", { title, id: media.id });
    revalidateCmsState();
    return NextResponse.json({ success: true, media }, { status: 201 });
  } catch (error) {
    logger.error("Media upload failed", { error: error instanceof Error ? error.message : "Unknown error" });
    return fail("We couldn't save this file. Please try again.", 500);
  }
}

// New: edit title, alt text, caption and tags.
export async function PATCH(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;

  if (!canAccess(request)) {
    return fail("You do not have permission to edit files.", 401);
  }

  try {
    const payload = await request.json();
    const id = String(payload.id ?? "").trim();
    if (!id) return fail("Please choose a file to edit.", 400);

    const data: Record<string, unknown> = {};
    if (typeof payload.title === "string" && payload.title.trim()) data.title = payload.title.trim();
    if (typeof payload.altText === "string") data.altText = payload.altText.trim();
    if (typeof payload.caption === "string") data.caption = payload.caption.trim();
    if (Array.isArray(payload.tags)) data.tags = payload.tags.map((tag: unknown) => String(tag).trim()).filter(Boolean);

    if (Object.keys(data).length === 0) return fail("There is nothing to update.", 400);

    const media = await prisma.media.update({ where: { id, deletedAt: null }, data });
    revalidateCmsState();
    return NextResponse.json({ success: true, media: toClient(media) });
  } catch (error) {
    if ((error as { code?: string } | null)?.code === "P2025") {
      return fail("This file no longer exists. Please refresh the page.", 404);
    }
    logger.error("Media update failed", { error: error instanceof Error ? error.message : "Unknown error" });
    return fail("We couldn't update this file. Please try again.", 500);
  }
}

export async function DELETE(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;

  if (!canAccess(request)) {
    return fail("You do not have permission to delete files.", 401);
  }

  try {
    const body = await request.json().catch(() => ({}));
    const id = String((body as { id?: string }).id ?? request.nextUrl.searchParams.get("id") ?? "").trim();
    const force =
      (body as { force?: boolean }).force === true || request.nextUrl.searchParams.get("force") === "true";

    if (!id) return fail("Please choose a file to delete.", 400);

    // Warn before removing a file that a page or blog post is using.
    if (!force) {
      const usage = await prisma.media.findUnique({
        where: { id },
        select: {
          _count: {
            select: { pageBlocks: true, featuredPostLinks: true, ogPostLinks: true, thumbnailPostLinks: true },
          },
        },
      });
      const used = usage
        ? usage._count.pageBlocks + usage._count.featuredPostLinks + usage._count.ogPostLinks + usage._count.thumbnailPostLinks
        : 0;
      if (used > 0) {
        return NextResponse.json(
          {
            success: false,
            code: "IN_USE",
            message: `This file is used in ${used} place${used === 1 ? "" : "s"} on your site. Deleting it may leave a broken image.`,
          },
          { status: 409 },
        );
      }
    }

    const media = await prisma.media.update({
      where: { id },
      data: { deletedAt: new Date(), status: "ARCHIVED", updatedAt: new Date() },
    });

    revalidateCmsState();
    return NextResponse.json({ success: true, media });
  } catch (error) {
    if ((error as { code?: string } | null)?.code === "P2025") {
      return fail("This file no longer exists. Please refresh the page.", 404);
    }
    logger.error("Media delete failed", { error: error instanceof Error ? error.message : "Unknown error" });
    return fail("We couldn't delete this file. Please try again.", 500);
  }
}