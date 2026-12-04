import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/infrastructure/database/prisma";
import { isMediaKey, mediaFileInfo, saveMediaFile } from "@/lib/media-storage";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const ALLOWED_TYPES = [...IMAGE_TYPES, ...VIDEO_TYPES];

function decode(url: string) {
  if (!url.startsWith("data:")) return null;
  const comma = url.indexOf(",");
  if (comma < 0) return null;
  const [type, encoding] = url.slice(5, comma).split(";");
  if (encoding !== "base64") return null;
  return { type: type.toLowerCase(), bytes: Buffer.from(url.slice(comma + 1), "base64") };
}

function parseRange(header: string | null, total: number): { start: number; end: number } | "unsatisfiable" | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return null;
  let start: number;
  let end: number;
  if (match[1] === "") {
    start = Math.max(total - Number(match[2]), 0);
    end = total - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? total - 1 : Math.min(Number(match[2]), total - 1);
  }
  if (start >= total || start > end) return "unsatisfiable";
  return { start, end };
}

const baseHeaders = (type: string) => ({
  "Content-Type": type,
  "Accept-Ranges": "bytes",
  "Cache-Control": "public, max-age=86400",
  "X-Content-Type-Options": "nosniff",
});

function fromDisk(request: NextRequest, info: { path: string; size: number; type: string }) {
  const total = info.size;
  if (total === 0) return new NextResponse("Not found", { status: 404 });
  const range = parseRange(request.headers.get("range"), total);
  if (range === "unsatisfiable") return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });

  const start = range ? range.start : 0;
  const end = range ? range.end : total - 1;
  const body = Readable.toWeb(createReadStream(info.path, { start, end })) as unknown as ReadableStream;
  return new NextResponse(body, {
    status: range ? 206 : 200,
    headers: {
      ...baseHeaders(info.type),
      "Content-Length": String(end - start + 1),
      ...(range ? { "Content-Range": `bytes ${start}-${end}/${total}` } : {}),
    },
  });
}

function fromMemory(request: NextRequest, type: string, bytes: Buffer) {
  const total = bytes.length;
  const range = VIDEO_TYPES.includes(type) ? parseRange(request.headers.get("range"), total) : null;
  if (range === "unsatisfiable") return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  if (range) {
    const chunk = bytes.subarray(range.start, range.end + 1);
    return new NextResponse(new Uint8Array(chunk), {
      status: 206,
      headers: { ...baseHeaders(type), "Content-Range": `bytes ${range.start}-${range.end}/${total}`, "Content-Length": String(chunk.length) },
    });
  }
  return new NextResponse(new Uint8Array(bytes), { headers: { ...baseHeaders(type), "Content-Length": String(total) } });
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  const item = await prisma.media.findFirst({ where: { id, deletedAt: null }, select: { url: true, mimeType: true } });
  if (!item) return new NextResponse("Not found", { status: 404 });

  // Images imported from a link: send the visitor to the original address.
  if (/^https?:\/\//i.test(item.url)) return NextResponse.redirect(item.url, 302);

  // Stored on disk.
  if (isMediaKey(item.url)) {
    const info = await mediaFileInfo(item.url);
    if (!info) return new NextResponse("File not found", { status: 404 });
    return fromDisk(request, info);
  }

  const decoded = decode(item.url);
  if (!decoded || !ALLOWED_TYPES.includes(decoded.type)) return new NextResponse("Unsupported media", { status: 415 });

  // Old videos stored inside the database move to disk the first time they are watched.
  if (VIDEO_TYPES.includes(decoded.type)) {
    try {
      const key = await saveMediaFile(decoded.bytes, decoded.type);
      await prisma.media.update({ where: { id }, data: { url: key } });
      const info = await mediaFileInfo(key);
      if (info) return fromDisk(request, info);
    } catch {
      // keep serving from the database copy if the disk is unavailable
    }
  }
  return fromMemory(request, decoded.type, decoded.bytes);
}
