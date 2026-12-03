import { auth } from "@/auth";
import { CmsShell } from "@/components/cms/admin-shell";
import { SettingsManager } from "@/components/cms/settings-manager";
import { ensureDefaultSettings } from "@/features/cms/settings-admin";
import { prisma } from "@/infrastructure/database/prisma";

export default async function CmsSettingsPage() {
  await ensureDefaultSettings();

  const [session, settings] = await Promise.all([
    auth(),
    prisma.setting.findMany({ where: { deletedAt: null }, orderBy: { key: "asc" } }),
  ]);

  return (
    <CmsShell title="Settings" description="Adjust global site settings and configuration.">
      <SettingsManager
        canEdit={session?.user?.role === "SUPER_ADMIN"}
        settings={settings.map((setting) => ({
          id: setting.id,
          key: setting.key,
          slug: setting.slug,
          value: setting.value,
          status: setting.status,
          version: setting.version,
        }))}
      />
    </CmsShell>
  );
}
