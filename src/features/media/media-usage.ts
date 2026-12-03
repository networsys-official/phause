import { prisma } from "@/infrastructure/database/prisma";

export type MediaUsage = { type: string; name: string; place: string; href: string };

const LIMIT = 1000;
const link = (base: string, term: string) => `${base}?focus=${encodeURIComponent(term)}`;

function blockLabel(type: unknown) {
  const text = String(type).toLowerCase().replace(/_/g, " ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} block`;
}

/** Everywhere an image is used: database links and plain-text references. Deleted items are ignored. */
export async function findMediaUsages(id: string): Promise<MediaUsage[]> {
  const media = await prisma.media.findUnique({ where: { id }, select: { url: true } });
  if (!media) return [];

  const needles = [`/api/media/file/${id}`];
  if (media.url && !media.url.startsWith("data:") && media.url.length <= 500) needles.push(media.url);
  const has = (value: unknown) => {
    if (value === null || value === undefined) return false;
    const text = typeof value === "string" ? value : JSON.stringify(value);
    return needles.some((needle) => text.includes(needle));
  };

  const live = { deletedAt: null };
  const [blocks, posts, docs, features, faqs, seos, gallery] = await Promise.all([
    prisma.pageBlock.findMany({ where: { ...live, page: { deletedAt: null } }, select: { type: true, mediaId: true, props: true, page: { select: { title: true } } }, take: LIMIT }),
    prisma.post.findMany({ where: live, select: { title: true, body: true, excerpt: true, featuredImageId: true, thumbnailImageId: true, ogImageId: true }, take: LIMIT }),
    prisma.docArticle.findMany({ where: live, select: { title: true, summary: true, intro: true, steps: true, bestPractices: true, tipText: true, videoUrl: true }, take: LIMIT }),
    prisma.feature.findMany({ where: live, select: { title: true, image: true, description: true }, take: LIMIT }),
    prisma.faq.findMany({ where: live, select: { question: true, answer: true }, take: LIMIT }),
    prisma.seo.findMany({ where: live, select: { slug: true, ogImage: true }, take: LIMIT }),
    prisma.galleryItem.findMany({ select: { id: true, imageUrl: true }, take: LIMIT }),
  ]);

  const out: MediaUsage[] = [];

  for (const block of blocks) {
    if (block.mediaId === id || has(block.props)) {
      out.push({ type: "Page", name: block.page.title, place: blockLabel(block.type), href: link("/studio/pages", block.page.title) });
    }
  }
  for (const post of posts) {
    const href = link("/studio/blog", post.title);
    if (post.featuredImageId === id) out.push({ type: "Blog post", name: post.title, place: "Featured image", href });
    if (post.thumbnailImageId === id) out.push({ type: "Blog post", name: post.title, place: "Thumbnail image", href });
    if (post.ogImageId === id) out.push({ type: "Blog post", name: post.title, place: "Social (OG) image", href });
    if (has(post.body) || has(post.excerpt)) out.push({ type: "Blog post", name: post.title, place: "Inside the post text", href });
  }
  for (const doc of docs) {
    if (has([doc.summary, doc.intro, doc.steps, doc.bestPractices, doc.tipText, doc.videoUrl])) {
      out.push({ type: "Knowledge Base", name: doc.title, place: "Article content", href: link("/studio/docs", doc.title) });
    }
  }
  for (const feature of features) {
    if (has(feature.image) || has(feature.description)) {
      out.push({ type: "Service", name: feature.title, place: "Service image", href: link("/studio/services", feature.title) });
    }
  }
  for (const faq of faqs) {
    if (has(faq.answer)) out.push({ type: "FAQ", name: faq.question, place: "Inside the answer", href: link("/studio/faqs", faq.question) });
  }
  for (const seo of seos) {
    if (has(seo.ogImage)) out.push({ type: "SEO", name: `/${seo.slug}`, place: "Social image", href: link("/studio/seo", `/${seo.slug}`) });
  }
  for (const item of gallery) {
    if (has(item.imageUrl)) out.push({ type: "Gallery", name: "Gallery item", place: "Gallery image", href: "" });
  }

  return out;
}
