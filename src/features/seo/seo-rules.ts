export const SEO_LIMITS = { titleMin: 30, titleMax: 60, descMin: 70, descMax: 160 } as const;

export const SEO_FIELDS = ["title", "description", "keywords", "canonical", "robots", "ogTitle", "ogDescription", "ogImage", "twitterCard"] as const;
export type SeoField = (typeof SEO_FIELDS)[number];
export type SeoValues = Record<SeoField, string>;
export type SeoInput = Partial<Record<SeoField, string | null | undefined>>;

export const ROBOTS_OPTIONS = [
  { value: "", label: "Default (search engines decide)" },
  { value: "index, follow", label: "Index and follow links" },
  { value: "noindex, nofollow", label: "Hide from search engines (noindex, nofollow)" },
] as const;

const ROBOTS_TOKENS = new Set(["index", "noindex", "follow", "nofollow"]);
const HARD = { title: 120, description: 320, keywords: 300, ogTitle: 120, ogDescription: 300, url: 500 } as const;

export const isNoindex = (robots: string) => /\bnoindex\b/i.test(robots);

/** Hard errors only. Length guidance (60 / 160) is a warning, never a block. */
export function validateSeoValues(input: SeoInput): Partial<Record<SeoField, string>> {
  const get = (field: SeoField) => (input[field] ?? "").trim();
  const errors: Partial<Record<SeoField, string>> = {};

  if (get("title").length > HARD.title) errors.title = "Title is far too long (max 120 characters).";
  if (get("description").length > HARD.description) errors.description = "Description is far too long (max 320 characters).";
  if (get("keywords").length > HARD.keywords) errors.keywords = "Keywords must be 300 characters or fewer.";
  if (get("ogTitle").length > HARD.ogTitle) errors.ogTitle = "Social title must be 120 characters or fewer.";
  if (get("ogDescription").length > HARD.ogDescription) errors.ogDescription = "Social description must be 300 characters or fewer.";

  const canonical = get("canonical");
  if (canonical && (!/^https:\/\/[^\s]+$/i.test(canonical) || canonical.length > HARD.url)) {
    errors.canonical = "Canonical must be a full https:// address.";
  }

  const image = get("ogImage");
  if (image && (!(/^https:\/\/[^\s]+$/i.test(image) || /^\/(?!\/)[^\s]*$/.test(image)) || image.length > HARD.url)) {
    errors.ogImage = "Image must be a path starting with / or a full https:// address.";
  }

  const robots = get("robots");
  if (robots) {
    const tokens = robots.toLowerCase().split(",").map((token) => token.trim()).filter(Boolean);
    if (tokens.length === 0 || tokens.some((token) => !ROBOTS_TOKENS.has(token))) {
      errors.robots = "Robots may only contain index, noindex, follow and nofollow.";
    }
  }

  const card = get("twitterCard");
  if (card && card !== "summary" && card !== "summary_large_image") errors.twitterCard = "Choose summary or summary_large_image.";

  return errors;
}

export type Health = { level: "good" | "needs-work" | "missing"; issues: string[] };

export function healthOf(values: SeoValues, dupes: { title: boolean; description: boolean } = { title: false, description: false }): Health {
  const title = values.title.trim();
  const description = values.description.trim();
  const issues: string[] = [];

  if (!title) issues.push("Missing page title");
  else if (title.length < SEO_LIMITS.titleMin) issues.push(`Title is short (${title.length}, aim for ${SEO_LIMITS.titleMin} to ${SEO_LIMITS.titleMax})`);
  else if (title.length > SEO_LIMITS.titleMax) issues.push(`Title may be cut off in results (${title.length} characters)`);

  if (!description) issues.push("Missing description");
  else if (description.length < SEO_LIMITS.descMin) issues.push(`Description is short (${description.length}, aim for ${SEO_LIMITS.descMin} to ${SEO_LIMITS.descMax})`);
  else if (description.length > SEO_LIMITS.descMax) issues.push(`Description may be cut off in results (${description.length} characters)`);

  if (dupes.title) issues.push("Another page uses the same title");
  if (dupes.description) issues.push("Another page uses the same description");
  if (values.canonical.trim() && validateSeoValues({ canonical: values.canonical }).canonical) issues.push("Canonical is not a full https:// address");
  if (isNoindex(values.robots)) issues.push("Hidden from search engines (noindex)");

  const level = !title || !description ? "missing" : issues.length > 0 ? "needs-work" : "good";
  return { level, issues };
}

/** Ids whose normalised title or description is shared with at least one other entry. */
export function findDuplicates(rows: Array<{ id: string; title: string; description: string }>) {
  const build = (pick: (row: { title: string; description: string }) => string) => {
    const groups = new Map<string, string[]>();
    for (const row of rows) {
      const key = pick(row).trim().toLowerCase();
      if (!key) continue;
      groups.set(key, [...(groups.get(key) ?? []), row.id]);
    }
    const dup = new Set<string>();
    for (const ids of groups.values()) if (ids.length > 1) ids.forEach((id) => dup.add(id));
    return dup;
  };
  return { title: build((row) => row.title), description: build((row) => row.description) };
}
