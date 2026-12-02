import { requireRole } from "@/lib/auth";
import { db, parseMaxPastChronicles, SUPPORTED_SEASONS } from "@afreqa/core";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const user = await requireRole(["SUPER_ADMIN", "ADMIN"]);
  const seasonalUiEnabled =
    process.env.SEASONAL_THEME_ADMIN_UI === "true" && user.role === "SUPER_ADMIN";

  const keys = [
    "chronicles.maxPast",
    "community.enabled",
    "community.excludeAfreqaNights",
    "email.welcomeEnabled",
    "contact.adminNotifyMode",
    "music.pastPicksVisible",
    "gallery.featuredVideoEnabled",
    "gallery.featuredVideoUrl",
    "gallery.featuredVideoTitle",
    "site.instagramUrl",
    "site.tiktokUrl",
    "site.xUrl",
    "site.youtubeUrl",
    "site.whatsappChannelUrl",
    "site.contactEmail",
    "site.contactPhone",
    "site.footerTagline",
    ...(seasonalUiEnabled
      ? ["theme.mode", "theme.season", "theme.startsAt", "theme.endsAt"]
      : []),
  ];

  const rows = await db.siteSetting.findMany({
    where: {
      key: { in: keys },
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
          Configure site links, email delivery, events, music, and gallery behaviour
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
        initialPastPicksVisible={map.get("music.pastPicksVisible") !== "false"}
        initialFeaturedVideoEnabled={map.get("gallery.featuredVideoEnabled") === "true"}
        initialFeaturedVideoUrl={map.get("gallery.featuredVideoUrl") || ""}
        initialFeaturedVideoTitle={map.get("gallery.featuredVideoTitle") || ""}
        initialInstagramUrl={map.get("site.instagramUrl") || ""}
        initialTiktokUrl={map.get("site.tiktokUrl") || ""}
        initialXUrl={map.get("site.xUrl") || ""}
        initialYoutubeUrl={map.get("site.youtubeUrl") || ""}
        initialWhatsappChannelUrl={map.get("site.whatsappChannelUrl") || ""}
        initialContactEmail={map.get("site.contactEmail") || ""}
        initialContactPhone={map.get("site.contactPhone") || ""}
        initialFooterTagline={map.get("site.footerTagline") || ""}
        seasonalUiEnabled={seasonalUiEnabled}
        seasonalOptions={seasonalUiEnabled ? [...SUPPORTED_SEASONS] : []}
        initialThemeMode={
          map.get("theme.mode") === "on" || map.get("theme.mode") === "off"
            ? (map.get("theme.mode") as "on" | "off")
            : "auto"
        }
        initialThemeSeason={seasonalUiEnabled ? map.get("theme.season") || SUPPORTED_SEASONS[0] : ""}
        initialThemeStartsAt={
          seasonalUiEnabled ? map.get("theme.startsAt") || "2026-12-20T00:00:00+03:00" : ""
        }
        initialThemeEndsAt={
          seasonalUiEnabled ? map.get("theme.endsAt") || "2027-01-03T23:59:59+03:00" : ""
        }
      />
    </div>
  );
}
