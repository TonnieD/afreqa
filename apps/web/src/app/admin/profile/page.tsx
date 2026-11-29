import { requireAuth } from "@/lib/auth";
import { isAdminNameUnset } from "@afreqa/core/events";
import { ProfileForm } from "@/components/admin/ProfileForm";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const user = await requireAuth();

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-afreqa-chrome-high/10">
        <h1 className="font-display font-extrabold text-2xl text-afreqa-chrome-high uppercase tracking-wide">
          My Profile
        </h1>
        <p className="text-xs text-afreqa-silver-mid mt-1 font-mono">
          Manage your personal operator display name
        </p>
      </div>

      <ProfileForm
        initialName={user.name}
        email={user.email}
        role={user.role}
        isUnset={isAdminNameUnset(user.name)}
      />
    </div>
  );
}
