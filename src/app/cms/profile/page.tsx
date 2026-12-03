import { CmsShell } from "@/components/cms/admin-shell";
import { ProfileManager } from "@/components/cms/profile-manager";

export default function CmsProfilePage() {
  return (
    <CmsShell title="Profile" description="Update your workspace profile and account security.">
      <ProfileManager />
    </CmsShell>
  );
}
