import { permanentRedirect } from "next/navigation";

/** Old address. The Knowledge Base now lives at /knowledge-base. */
export default function LegacyDocsRedirect() {
  permanentRedirect("/knowledge-base");
}
