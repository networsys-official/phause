import { prisma } from "@/infrastructure/database/prisma";

export const defaultSettingRows = [
  { key: "siteName", value: "Phause" },
  { key: "timezone", value: "UTC" },
  { key: "publishingMode", value: "Draft + publish" },
  { key: "cmsApiEnabled", value: "true" },
  { key: "mediaPipelineEnabled", value: "true" },
  { key: "seoSyncEnabled", value: "true" },
  { key: "supportEmail", value: "hello@phause.com" },
  { key: "supportPhone", value: "" },
  { key: "logoUrl", value: "/logo/phause-logo.png" },
] as const;

/** Creates (or restores) any default setting that is missing. Existing values are never overwritten. */
export async function ensureDefaultSettings() {
  const present = await prisma.setting.findMany({
    where: { deletedAt: null, key: { in: defaultSettingRows.map((row) => row.key) } },
    select: { key: true },
  });
  const have = new Set(present.map((row) => row.key));

  for (const entry of defaultSettingRows) {
    if (have.has(entry.key)) continue;
    await prisma.setting.upsert({
      where: { key: entry.key },
      update: { value: entry.value, status: "PUBLISHED", deletedAt: null, publishedAt: new Date(), version: { increment: 1 } },
      create: { key: entry.key, slug: entry.key, value: entry.value, status: "PUBLISHED", publishedAt: new Date(), version: 1 },
    });
  }
}
