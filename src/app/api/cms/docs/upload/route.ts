import { createHash } from "node:crypto";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/infrastructure/database/prisma";
import { requireCmsWriteAccess } from "@/features/cms/cms-write-access";
import { revalidateCmsState } from "@/features/cms/cms-revalidation";
import { normalizeSlug } from "@/features/cms/cms-service";
import { hasCmsRequestAccess } from "@/lib/cms-access";
import { logger } from "@/shared/lib/logger";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { checkUploadSize } from "@/lib/upload-guard";
import { saveMediaFile } from "@/lib/media-storage";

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

const STATIC_TYPES: Record<string, string> = {
  ".mp4": "video/mp4", ".webm": "video/webm",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
};

/** Files that ship with the site in public/docs/videos or public/docs/images. */
async function listStaticFiles(kind: "video" | "image") {
  const folder = kind === "video" ? "videos" : "images";
  try {
    const dir = path.join(process.cwd(), "public", "docs", folder);
    const names = (await readdir(dir)).filter((name) => STATIC_TYPES[path.extname(name).toLowerCase()]?.startsWith(`${kind}/`)).sort();
    return await Promise.all(
      names.map(async (name) => {
        const info = await stat(path.join(dir, name));
        const words = name.replace(/\.[^.]+$/, "").replace(/^\d+-/, "").replace(/[-_]+/g, " ");
        return {
          id: `static:${name}`,
          title: words.charAt(0).toUpperCase() + words.slice(1),
          filename: name,
          mimeType: STATIC_TYPES[path.extname(name).toLowerCase()],
          size: info.size,
          src: `/docs/${folder}/${encodeURIComponent(name)}`,
        };
      }),
    );
  } catch {
    return [];
  }
}

const PAGE_SIZE = 24;

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return fail("You do not have permission to view files.", 401);
  if (!["ADMIN", "SUPER_ADMIN", "EDITOR", "AUTHOR"].includes(String(session.user.role ?? ""))) {
    return fail("You do not have permission to view files.", 403);
  }
  const params = request.nextUrl.searchParams;
  const kind = params.get("kind") === "video" ? "video" : "image";
  const q = (params.get("q") ?? "").trim().slice(0, 100);
  const offset = Math.max(0, Math.floor(Number(params.get("offset")) || 0));

  try {
    const where = {
      deletedAt: null,
      mimeType: { startsWith: `${kind}/` },
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { filename: { contains: q, mode: "insensitive" as const } }] } : {}),
    };
    const [rows, total] = await Promise.all([
      prisma.media.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: offset,
        take: PAGE_SIZE + 1,
        select: { id: true, title: true, filename: true, mimeType: true, size: true, createdAt: true },
      }),
      prisma.media.count({ where }),
    ]);
    const hasMore = rows.length > PAGE_SIZE;
    const uploaded = rows.slice(0, PAGE_SIZE).map((r) => ({ ...r, src: `/api/media/file/${r.id}` }));

    // Shipped files appear once, at the top of the first page.
    let shipped: Awaited<ReturnType<typeof listStaticFiles>> = [];
    if (offset === 0) {
      const needle = q.toLowerCase();
      shipped = (await listStaticFiles(kind)).filter((item) => !needle || `${item.title} ${item.filename}`.toLowerCase().includes(needle));
    }
    return NextResponse.json({ success: true, items: [...shipped, ...uploaded], hasMore, total: total + shipped.length });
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

    // Videos go to disk. Images stay in the database because the Media screen reads their url directly.
    const onDisk = kind === "video";
    const url = onDisk ? "" : `data:${mimeType};base64,${bytes.toString("base64")}`;
    const checksum = createHash("sha256").update(onDisk ? bytes : url).digest("hex");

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
        url: onDisk ? await saveMediaFile(bytes, mimeType) : url,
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
