import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/infrastructure/database/prisma";
import { requireCmsWriteAccess } from "@/features/cms/cms-write-access";
import { revalidateCmsState } from "@/features/cms/cms-revalidation";
import { normalizeSlug } from "@/features/cms/cms-service";
import { hasCmsRequestAccess } from "@/lib/cms-access";
import { logger } from "@/shared/lib/logger";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { checkUploadSize } from "@/lib/upload-guard";

const MAX_VIDEO = 25 * 1024 * 1024;
const MAX_IMAGE = 5 * 1024 * 1024;

function fail(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

/** Identify the file from its first bytes, so a renamed file can't slip through. */
function sniff(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.toString("ascii", 0, 3) === "GIF") return "image/gif";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "video/webm";
  if (b.toString("ascii", 4, 8) === "ftyp") return "video/mp4";
  return null;
}

async function uniqueSlug(base: string) {
  const root = base || "media";
  let candidate = root;
  let n = 2;
  while (await prisma.media.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    candidate = `${root}-${n++}`;
  }
  return candidate;
}

export async function GET(request: NextRequest) {
  if (!hasCmsRequestAccess(request.headers)) return fail("You do not have permission to view files.", 401);
  const kind = request.nextUrl.searchParams.get("kind") === "video" ? "video" : "image";
  try {
    const rows = await prisma.media.findMany({
      where: { deletedAt: null, mimeType: { startsWith: `${kind}/` } },
      orderBy: { createdAt: "desc" },
      take: 60,
      select: { id: true, title: true, filename: true, mimeType: true, size: true, createdAt: true },
    });
    return NextResponse.json({
      success: true,
      items: rows.map((r) => ({ ...r, src: `/api/media/file/${r.id}` })),
    });
  } catch (error) {
    logger.error("Docs media list failed", { error: error instanceof Error ? error.message : "Unknown error" });
    return fail("We couldn't load your files. Please try again.", 500);
  }
}

export async function POST(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;
  if (!hasCmsRequestAccess(request.headers)) return fail("You do not have permission to upload files.", 401);

  const key = request.headers.get("x-forwarded-for") ?? "global";
  if (!checkRateLimit(`docs-upload:${key}`, 20, 60_000).allowed) {
    return fail("Too many uploads. Please wait a minute and try again.", 429);
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    const kind = form.get("kind") === "video" ? "video" : "image";
    if (!(file instanceof File)) return fail("Please choose a file to upload.", 400);
    const emptyError = checkUploadSize(file);
    if (emptyError) return fail(emptyError, 400);

    const limit = kind === "video" ? MAX_VIDEO : MAX_IMAGE;
    if (file.size > limit) {
      return fail(`This file is larger than ${limit / 1024 / 1024} MB. Please choose a smaller one.`, 413);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const mimeType = sniff(bytes);
    if (!mimeType || !mimeType.startsWith(`${kind}/`)) {
      return fail(
        kind === "video" ? "Please upload an MP4 or WebM video." : "Please upload a PNG, JPG, WebP or GIF image.",
        400,
      );
    }

    const url = `data:${mimeType};base64,${bytes.toString("base64")}`;
    const checksum = createHash("sha256").update(url).digest("hex");

    const existing = await prisma.media.findUnique({ where: { checksum } });
    if (existing) {
      const media = existing.deletedAt
        ? await prisma.media.update({ where: { id: existing.id }, data: { deletedAt: null, status: "PUBLISHED" } })
        : existing;
      return NextResponse.json({ success: true, id: media.id, src: `/api/media/file/${media.id}`, mimeType, duplicate: true });
    }

    const title = file.name.replace(/\.[^.]+$/, "").slice(0, 120) || (kind === "video" ? "Video" : "Image");
    const media = await prisma.media.create({
      data: {
        slug: await uniqueSlug(normalizeSlug(title)),
        title,
        filename: file.name.slice(0, 200),
        mimeType,
        url,
        altText: title,
        caption: title,
        size: file.size,
        checksum,
        tags: ["docs"],
        status: "PUBLISHED",
        version: 1,
      },
    });

    logger.info("Docs media uploaded", { id: media.id, mimeType, size: file.size });
    revalidateCmsState();
    return NextResponse.json({ success: true, id: media.id, src: `/api/media/file/${media.id}`, mimeType }, { status: 201 });
  } catch (error) {
    logger.error("Docs media upload failed", { error: error instanceof Error ? error.message : "Unknown error" });
    return fail("We couldn't save this file. Please try again.", 500);
  }
}
