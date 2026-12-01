import { requireRole } from "@/lib/auth";
import { db, parseMaxPastChronicles } from "@afreqa/core";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const user = await requireRole(["SUPER_ADMIN", "ADMIN"]);

  const rows = await db.siteSetting.findMany({
    where: {
      key: {
        in: [
          "chronicles.maxPast",
          "community.enabled",
          "community.excludeAfreqaNights",
          "email.welcomeEnabled",
          "contact.adminNotifyMode",
        ],
      },
    },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-afreqa-chrome-high/10">
        <h1 className="font-display font-extrabold text-2xl text-afreqa-chrome-high uppercase tracking-wide">
          Site Settings
        </h1>
        <p className="text-xs text-afreqa-silver-mid mt-1 font-mono">
          Configure Past Chronicles cap, community listings, and email delivery behaviour
        </p>
      </div>

      <SettingsForm
        adminEmail={user.email}
        initialMaxPast={parseMaxPastChronicles(map.get("chronicles.maxPast"))}
        initialCommunityEnabled={map.get("community.enabled") !== "false"}
        initialExcludeAfreqaNights={map.get("community.excludeAfreqaNights") !== "false"}
        initialWelcomeEnabled={map.get("email.welcomeEnabled") !== "false"}
        initialAdminNotifyMode={
          map.get("contact.adminNotifyMode") === "daily-digest" ? "daily-digest" : "immediate"
        }
      />
    </div>
  );
}
