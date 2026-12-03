import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const ALLOWED_TYPES = [...IMAGE_TYPES, ...VIDEO_TYPES];

// Decoding a large base64 video on every Range request is slow, so keep the last few in memory.
const videoCache = new Map<string, { type: string; bytes: Buffer }>();
const CACHE_MAX = 3;

function decode(url: string) {
  if (!url.startsWith("data:")) return null;
  const comma = url.indexOf(",");
  if (comma < 0) return null;
  const [type, encoding] = url.slice(5, comma).split(";");
  if (encoding !== "base64") return null;
  return { type: type.toLowerCase(), bytes: Buffer.from(url.slice(comma + 1), "base64") };
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  let file = videoCache.get(id) ?? null;
  if (!file) {
    const item = await prisma.media.findFirst({
      where: { id, deletedAt: null },
      select: { url: true, mimeType: true },
    });
    if (!item) return new NextResponse("Not found", { status: 404 });

    // Images imported from a link: send the visitor to the original address.
    if (/^https?:\/\//i.test(item.url)) return NextResponse.redirect(item.url, 302);

    const decoded = decode(item.url);
    if (!decoded || !ALLOWED_TYPES.includes(decoded.type)) {
      return new NextResponse("Unsupported media", { status: 415 });
    }
    file = decoded;
    if (VIDEO_TYPES.includes(decoded.type)) {
      if (videoCache.size >= CACHE_MAX) videoCache.delete(videoCache.keys().next().value as string);
      videoCache.set(id, decoded);
    }
  }

  const { type, bytes } = file;
  const total = bytes.length;
  const headers: Record<string, string> = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
    "X-Content-Type-Options": "nosniff",
  };

  const range = request.headers.get("range");
  if (range && VIDEO_TYPES.includes(type)) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (match && (match[1] || match[2])) {
      let start: number;
      let end: number;
      if (match[1] === "") {
        start = Math.max(total - Number(match[2]), 0);
        end = total - 1;
      } else {
        start = Number(match[1]);
        end = match[2] === "" ? total - 1 : Math.min(Number(match[2]), total - 1);
      }
      if (start >= total || start > end) {
        return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
      }
      const chunk = bytes.subarray(start, end + 1);
      return new NextResponse(new Uint8Array(chunk), {
        status: 206,
        headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${total}`, "Content-Length": String(chunk.length) },
      });
    }
  }

  return new NextResponse(new Uint8Array(bytes), {
    headers: { ...headers, "Content-Length": String(total) },
  });
}
