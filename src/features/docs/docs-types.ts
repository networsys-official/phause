export const ITEM_KINDS = ["p", "bullet", "number", "check", "note", "code", "h"] as const;
export type DocItemKind = (typeof ITEM_KINDS)[number];
export type DocItem = { label: string; text: string; kind?: DocItemKind };
export type DocStep = { title: string; intro: string; image: string; caption: string; items: DocItem[] };

export type DocArticleView = {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  intro: string;
  steps: DocStep[];
  bestPractices: DocItem[];
  tipTitle: string;
  tipText: string;
  videoUrl: string;
  readMinutes: number;
  position: number;
  status: string;
  updatedAt: string;
};

export type DocSeed = Omit<DocArticleView, "id" | "status" | "updatedAt">;

export function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "article"
  );
}

function str(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanImage(value: unknown, strict: boolean) {
  const image = str(value, 2000);
  if (!image) return "";
  if (image.startsWith("/") && !image.startsWith("//")) return image;
  if (/^https?:\/\/\S+$/i.test(image)) return image;
  if (strict) throw new Error("Screenshot must be an https:// link or a path starting with /");
  return "";
}

function cleanVideo(value: unknown) {
  const video = str(value, 2000);
  if (!video) return "";
  if (video.startsWith("/") && !video.startsWith("//")) return video;
  if (/^https?:\/\/\S+$/i.test(video)) return video;
  throw new Error("Video must be an https:// link or a path starting with /");
}

export function cleanItems(value: unknown): DocItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      const kind = ITEM_KINDS.find((k) => k === row.kind);
      return { label: str(row.label, 200), text: str(row.text, 2000), ...(kind ? { kind } : {}) };
    })
    .filter((item) => item.label || item.text);
}

export function cleanSteps(value: unknown, strict = false): DocStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      return {
        title: str(row.title, 200),
        intro: str(row.intro, 2000),
        image: cleanImage(row.image, strict),
        caption: str(row.caption, 300),
        items: cleanItems(row.items),
      };
    })
    .filter((step) => step.title);
}

export function parseArticleInput(payload: Record<string, unknown>) {
  const title = str(payload.title, 200);
  if (!title) throw new Error("Title is required.");

  const slug = slugify(str(payload.slug, 200) || title);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Slug can only use lowercase letters, numbers and hyphens.");
  }

  const readMinutes = Math.min(60, Math.max(1, Math.round(Number(payload.readMinutes) || 3)));
  const position = Math.min(9999, Math.max(0, Math.round(Number(payload.position) || 0)));

  return {
    id: typeof payload.id === "string" && payload.id ? payload.id : undefined,
    title,
    slug,
    category: str(payload.category, 120) || "General",
    summary: str(payload.summary, 600),
    intro: str(payload.intro, 3000),
    steps: cleanSteps(payload.steps, true),
    bestPractices: cleanItems(payload.bestPractices),
    tipTitle: str(payload.tipTitle, 200),
    tipText: str(payload.tipText, 1000),
    videoUrl: cleanVideo(payload.videoUrl),
    readMinutes,
    position,
    status: String(payload.status ?? "DRAFT").toUpperCase() === "PUBLISHED" ? ("PUBLISHED" as const) : ("DRAFT" as const),
  };
}

export type VideoEmbed = { kind: "file" | "iframe" | "link"; src: string };

/** Turns what an editor pasted (file path, YouTube, Vimeo, Loom, Drive, mp4 link) into something we can play. */
export function getVideoEmbed(raw: string): VideoEmbed | null {
  const url = (raw ?? "").trim();
  if (!url) return null;
  if (url.startsWith("/") || /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url) || url.includes("/api/media/file/")) {
    return { kind: "file", src: url };
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { kind: "link", src: url };
  }
  const host = parsed.hostname.replace(/^www\./, "");
  const id = (value: string | null | undefined) => (value && /^[\w-]+$/.test(value) ? value : null);
  const iframe = (src: string): VideoEmbed => ({ kind: "iframe", src });

  if (host === "youtu.be") {
    const v = id(parsed.pathname.slice(1));
    if (v) return iframe(`https://www.youtube-nocookie.com/embed/${v}`);
  }
  if (host.endsWith("youtube.com")) {
    const v = id(parsed.searchParams.get("v")) ?? id(parsed.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1]);
    if (v) return iframe(`https://www.youtube-nocookie.com/embed/${v}`);
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const v = id(parsed.pathname.match(/(\d{5,})/)?.[1]);
    if (v) return iframe(`https://player.vimeo.com/video/${v}`);
  }
  if (host === "loom.com") {
    const v = id(parsed.pathname.match(/^\/(?:share|embed)\/([\w-]+)/)?.[1]);
    if (v) return iframe(`https://www.loom.com/embed/${v}`);
  }
  if (host === "drive.google.com") {
    const v = id(parsed.pathname.match(/\/file\/d\/([\w-]+)/)?.[1]);
    if (v) return iframe(`https://drive.google.com/file/d/${v}/preview`);
  }
  return { kind: "link", src: url };
}
