import { permanentRedirect } from "next/navigation";

/** Old article address. Sends visitors to the same article under /knowledge-base. */
export default async function LegacyDocArticleRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  permanentRedirect(`/knowledge-base/${encodeURIComponent(slug)}`);
}
