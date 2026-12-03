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
