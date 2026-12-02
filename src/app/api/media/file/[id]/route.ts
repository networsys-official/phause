import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const item = await prisma.media.findFirst({
    where: { id, deletedAt: null },
    select: { url: true, mimeType: true },
  });
  if (!item) return new NextResponse("Not found", { status: 404 });

  // Images imported from a link: send the visitor to the original address.
  if (/^https?:\/\//i.test(item.url)) return NextResponse.redirect(item.url, 302);

  const match = /^data:([^;,]+);base64,(.*)$/.exec(item.url);
  if (!match || !ALLOWED_TYPES.includes(match[1])) {
    return new NextResponse("Unsupported media", { status: 415 });
  }

  const bytes = new Uint8Array(Buffer.from(match[2], "base64"));
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": match[1],
      "Content-Length": String(bytes.length),
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
