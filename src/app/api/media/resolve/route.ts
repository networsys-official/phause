import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { hasCmsRequestAccess } from "@/lib/cms-access";

export const runtime = "nodejs";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const TIMEOUT_MS = 8000;
const MAX_HTML = 600000;
const NO_PICTURE =
  'is a web page with no picture we can use. Open the page, right-click the image, choose "Copy image address" and paste that instead.';

class ResolveError extends Error {}

function fail(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

function isPrivateAddress(address: string): boolean {
  const ip = address.toLowerCase();
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  if (ip.startsWith("::ffff:")) return isPrivateAddress(ip.slice(7));
  return ip === "::" || ip === "::1" || ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe8") || ip.startsWith("fe9") || ip.startsWith("fea") || ip.startsWith("feb");
}

async function assertPublicUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ResolveError("is not a valid web link. Paste the full address starting with https://");
  }
  if (url.protocol === "data:") {
    throw new ResolveError(
      "is the image's embedded code, not a web link. Use \"Upload images\" to add it from your computer, or paste a link starting with https://",
    );
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ResolveError("is not a web link. Paste the full address starting with https://");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const blocked = new ResolveError("points to a private address, so it can't be imported.");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw blocked;
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw blocked;
    return;
  }
  const records = await lookup(host, { all: true });
  if (!records.length || records.some((record) => isPrivateAddress(record.address))) throw blocked;
}

async function safeFetch(start: string, accept: string) {
  let current = start;
  for (let hop = 0; hop <= 4; hop += 1) {
    await assertPublicUrl(current);
    const controller = new AbortController();
    setTimeout(() => controller.abort(), TIMEOUT_MS);
    const response = await fetch(current, {
      redirect: "manual",
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; PhauseCMS/1.0)", Accept: accept },
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new ResolveError("redirects to somewhere we can't follow.");
      current = new URL(location, current).toString();
      continue;
    }
    return { response, finalUrl: current };
  }
  throw new ResolveError("redirects too many times.");
}

function typeOf(response: Response) {
  const type = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  return type === "image/jpg" ? "image/jpeg" : type;
}

function attr(tag: string, name: string) {
  const match = new RegExp("(?:^|\\s)" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", "i").exec(tag);
  return match ? (match[1] ?? match[2] ?? "") : "";
}

function findPageImage(html: string, base: string) {
  const wanted = ["og:image", "og:image:secure_url", "og:image:url", "twitter:image", "twitter:image:src"];
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const key of wanted) {
    for (const tag of tags) {
      const id = (attr(tag, "property") || attr(tag, "name")).toLowerCase();
      if (id !== key) continue;
      const content = attr(tag, "content").replace(/&amp;/g, "&").trim();
      if (!content) continue;
      try {
        return new URL(content, base).toString();
      } catch {
        // try the next tag
      }
    }
  }
  const rel = /<link\b[^>]*rel=["']image_src["'][^>]*>/i.exec(html);
  if (rel) {
    const href = attr(rel[0], "href").replace(/&amp;/g, "&").trim();
    if (href) {
      try {
        return new URL(href, base).toString();
      } catch {
        // ignore
      }
    }
  }
  return "";
}

export async function POST(request: NextRequest) {
  if (!hasCmsRequestAccess(request.headers)) {
    return fail("could not be checked because your session expired. Please sign in again.", 401);
  }
  const body = (await request.json().catch(() => ({}))) as { url?: unknown };
  const url = typeof body.url === "string" ? body.url.trim() : "";
  if (!url || url.length > 2000) return fail("is not a valid web link.", 422);

  try {
    const first = await safeFetch(url, "image/*,text/html;q=0.9");
    const type = typeOf(first.response);

    if (ALLOWED_TYPES.includes(type)) {
      await first.response.body?.cancel();
      return NextResponse.json({ success: true, imageUrl: first.finalUrl, mimeType: type });
    }
    if (type.startsWith("image/")) {
      await first.response.body?.cancel();
      throw new ResolveError("is a picture in a format we can't use. Only PNG, JPG, WebP or GIF are supported.");
    }
    if (!type.includes("html")) {
      await first.response.body?.cancel();
      throw new ResolveError("is not a picture or a web page.");
    }

    const html = (await first.response.text()).slice(0, MAX_HTML);
    const candidate = findPageImage(html, first.finalUrl);
    if (!candidate) throw new ResolveError(NO_PICTURE);

    const second = await safeFetch(candidate, "image/*");
    const secondType = typeOf(second.response);
    await second.response.body?.cancel();
    if (!ALLOWED_TYPES.includes(secondType)) {
      throw new ResolveError("has a picture in a format we can't use. Only PNG, JPG, WebP or GIF are supported.");
    }
    return NextResponse.json({ success: true, imageUrl: second.finalUrl, mimeType: secondType });
  } catch (error) {
    if (error instanceof ResolveError) return fail(error.message, 422);
    return fail("could not be reached. Check that the link is correct and public, then try again.", 422);
  }
}
