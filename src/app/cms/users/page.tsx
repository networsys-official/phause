import { CmsShell } from "@/components/cms/admin-shell";
import { UsersManager } from "@/components/cms/users-manager";

export default function CmsUsersPage() {
  return (
    <CmsShell title="Users" description="Manage workspace access and roles for your content team.">
      <UsersManager />
    </CmsShell>
  );
}
