"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  CheckCircle2,
  Sliders,
  Mail,
  Send,
  Globe,
  Calendar,
  Music,
  Film,
  Sparkles,
} from "lucide-react";

type SettingsTab = "general" | "email" | "events" | "music" | "gallery" | "seasonal";

interface SettingsFormProps {
  adminEmail: string;
  initialMaxPast: number;
  initialCommunityEnabled: boolean;
  initialExcludeAfreqaNights: boolean;
  initialWelcomeEnabled: boolean;
  initialAdminNotifyMode: "immediate" | "daily-digest";
  initialPastPicksVisible: boolean;
  initialFeaturedVideoEnabled: boolean;
  initialFeaturedVideoUrl: string;
  initialFeaturedVideoTitle: string;
  initialInstagramUrl: string;
  initialTiktokUrl: string;
  initialXUrl: string;
  initialYoutubeUrl: string;
  initialWhatsappChannelUrl: string;
  initialContactEmail: string;
  initialContactPhone: string;
  initialFooterTagline: string;
  seasonalUiEnabled?: boolean;
  seasonalOptions?: string[];
  initialThemeMode?: "auto" | "on" | "off";
  initialThemeSeason?: string;
  initialThemeStartsAt?: string;
  initialThemeEndsAt?: string;
}

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Globe; requiresFlag?: boolean }> = [
  { id: "general", label: "General", icon: Globe },
  { id: "email", label: "Email", icon: Mail },
  { id: "events", label: "Events", icon: Calendar },
  { id: "music", label: "Music", icon: Music },
  { id: "gallery", label: "Gallery", icon: Film },
  { id: "seasonal", label: "Seasonal Theme", icon: Sparkles, requiresFlag: true },
];

export function SettingsForm({
  adminEmail,
  initialMaxPast,
  initialCommunityEnabled,
  initialExcludeAfreqaNights,
  initialWelcomeEnabled,
  initialAdminNotifyMode,
  initialPastPicksVisible,
  initialFeaturedVideoEnabled,
  initialFeaturedVideoUrl,
  initialFeaturedVideoTitle,
  initialInstagramUrl,
  initialTiktokUrl,
  initialXUrl,
  initialYoutubeUrl,
  initialWhatsappChannelUrl,
  initialContactEmail,
  initialContactPhone,
  initialFooterTagline,
  seasonalUiEnabled = false,
  seasonalOptions = [],
  initialThemeMode = "auto",
  initialThemeSeason = "",
  initialThemeStartsAt = "",
  initialThemeEndsAt = "",
}: SettingsFormProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");

  // Events
  const [maxPast, setMaxPast] = useState(String(initialMaxPast));
  const [communityEnabled, setCommunityEnabled] = useState(initialCommunityEnabled);
  const [excludeAfreqaNights, setExcludeAfreqaNights] = useState(initialExcludeAfreqaNights);

  // Email
  const [welcomeEnabled, setWelcomeEnabled] = useState(initialWelcomeEnabled);
  const [adminNotifyMode, setAdminNotifyMode] = useState<"immediate" | "daily-digest">(
    initialAdminNotifyMode,
  );

  // Music
  const [pastPicksVisible, setPastPicksVisible] = useState(initialPastPicksVisible);

  // Gallery
  const [featuredVideoEnabled, setFeaturedVideoEnabled] = useState(initialFeaturedVideoEnabled);
  const [featuredVideoUrl, setFeaturedVideoUrl] = useState(initialFeaturedVideoUrl);
  const [featuredVideoTitle, setFeaturedVideoTitle] = useState(initialFeaturedVideoTitle);

  // General
  const [instagramUrl, setInstagramUrl] = useState(initialInstagramUrl);
  const [tiktokUrl, setTiktokUrl] = useState(initialTiktokUrl);
  const [xUrl, setXUrl] = useState(initialXUrl);
  const [youtubeUrl, setYoutubeUrl] = useState(initialYoutubeUrl);
  const [whatsappChannelUrl, setWhatsappChannelUrl] = useState(initialWhatsappChannelUrl);
  const [contactEmail, setContactEmail] = useState(initialContactEmail);
  const [contactPhone, setContactPhone] = useState(initialContactPhone);
  const [footerTagline, setFooterTagline] = useState(initialFooterTagline);

  // Seasonal (only active when flag + SUPER_ADMIN)
  const [themeMode, setThemeMode] = useState<"auto" | "on" | "off">(initialThemeMode);
  const [themeSeason, setThemeSeason] = useState(initialThemeSeason);
  const [themeStartsAt, setThemeStartsAt] = useState(initialThemeStartsAt);
  const [themeEndsAt, setThemeEndsAt] = useState(initialThemeEndsAt);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [testingEmail, setTestingEmail] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    const parsedMaxPast = Number(maxPast);
    if (!Number.isInteger(parsedMaxPast) || parsedMaxPast < 0 || parsedMaxPast > 12) {
      setError("Past Chronicles Cap must be a whole number between 0 and 12.");
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxPast: parsedMaxPast,
          communityEnabled,
          excludeAfreqaNights,
          welcomeEnabled,
          adminNotifyMode,
          pastPicksVisible,
          featuredVideoEnabled,
          featuredVideoUrl,
          featuredVideoTitle,
          instagramUrl,
          tiktokUrl,
          xUrl,
          youtubeUrl,
          whatsappChannelUrl,
          contactEmail,
          contactPhone,
          footerTagline,
          ...(seasonalUiEnabled
            ? { themeMode, themeSeason, themeStartsAt, themeEndsAt }
            : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to update settings");
      } else {
        setSaved(true);
        router.refresh();
      }
    } catch {
      setError("Network error while saving settings");
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/settings/test-email", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTestResult({ ok: false, text: data.error || "Test email request failed." });
      } else if (data.status === "sent") {
        setTestResult({ ok: true, text: `Test email sent to ${adminEmail}.` });
      } else if (data.status === "skipped_allowlist") {
        setTestResult({
          ok: false,
          text: `Not sent: ${adminEmail} is blocked by EMAIL_ALLOWLIST.`,
        });
      } else if (data.status === "unconfigured") {
        setTestResult({
          ok: false,
          text: "Not sent: mail transport (SMTP) is not configured.",
        });
      } else if (data.status === "budget_exceeded") {
        setTestResult({
          ok: false,
          text: "Not sent: rolling 24-hour email limit reached.",
        });
      } else {
        setTestResult({
          ok: false,
          text: `Delivery failed (${data.error || data.status || "unknown"}).`,
        });
      }
    } catch {
      setTestResult({ ok: false, text: "Network error sending test email." });
    } finally {
      setTestingEmail(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2">
        {TABS.filter((tab) => !tab.requiresFlag || seasonalUiEnabled).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider border transition ${
                active
                  ? "bg-afreqa-teal text-afreqa-shadow border-afreqa-teal"
                  : "bg-afreqa-stage/60 text-afreqa-silver-mid border-white/10 hover:text-white hover:border-white/20"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 p-6 space-y-6"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-white/10">
          <div className="p-2.5 rounded-xl bg-pink-500/10 text-pink-400">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-afreqa-chrome-high">
              {TABS.find((t) => t.id === activeTab)?.label} Settings
            </h2>
            <p className="text-xs text-afreqa-silver-mid font-mono">
              Changes revalidate public ISR pages automatically
            </p>
          </div>
        </div>

        {/* GENERAL TAB */}
        {activeTab === "general" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  Instagram URL (`site.instagramUrl`)
                </label>
                <input
                  type="url"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://instagram.com/afreqa_"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  TikTok URL (`site.tiktokUrl`)
                </label>
                <input
                  type="url"
                  value={tiktokUrl}
                  onChange={(e) => setTiktokUrl(e.target.value)}
                  placeholder="https://tiktok.com/@afreqa_"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  X (Twitter) URL (`site.xUrl`)
                </label>
                <input
                  type="url"
                  value={xUrl}
                  onChange={(e) => setXUrl(e.target.value)}
                  placeholder="https://x.com/afreqa_"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  YouTube URL (`site.youtubeUrl`)
                </label>
                <input
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://youtube.com/@afreqa"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                WhatsApp Channel URL (`site.whatsappChannelUrl`)
              </label>
              <input
                type="url"
                value={whatsappChannelUrl}
                onChange={(e) => setWhatsappChannelUrl(e.target.value)}
                placeholder="https://whatsapp.com/channel/..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  Public Contact Email (`site.contactEmail`)
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Leave blank to hide email on /contact"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  Public Contact Phone (`site.contactPhone`)
                </label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+254700000000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                Footer Tagline (`site.footerTagline`, max 240 chars)
              </label>
              <textarea
                rows={2}
                maxLength={240}
                value={footerTagline}
                onChange={(e) => setFooterTagline(e.target.value)}
                placeholder="Kenya's Hub for Electronic Dance Music."
                className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
              />
            </div>
          </div>
        )}

        {/* EMAIL TAB */}
        {activeTab === "email" && (
          <div className="space-y-4">
            <label className="flex items-start gap-3 p-4 rounded-xl bg-black/30 border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={welcomeEnabled}
                onChange={(e) => setWelcomeEnabled(e.target.checked)}
                className="mt-0.5 rounded border-white/20 bg-black text-afreqa-teal focus:ring-afreqa-teal"
              />
              <div>
                <div className="text-xs font-mono font-bold uppercase text-white">
                  Send Welcome Email on Verification (`email.welcomeEnabled`)
                </div>
                <p className="text-[11px] text-afreqa-silver-mid mt-1">
                  Disable to conserve daily email budget while keeping verification active.
                </p>
              </div>
            </label>

            <div>
              <label
                htmlFor="settings-notify-mode"
                className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5"
              >
                Contact / Partner / Vendor Admin Notifications (`contact.adminNotifyMode`)
              </label>
              <select
                id="settings-notify-mode"
                value={adminNotifyMode}
                onChange={(e) =>
                  setAdminNotifyMode(
                    e.target.value === "daily-digest" ? "daily-digest" : "immediate",
                  )
                }
                className="w-full sm:w-72 px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
              >
                <option value="immediate">Immediate (per submission)</option>
                <option value="daily-digest">Daily Digest (summary via cron)</option>
              </select>
            </div>
          </div>
        )}

        {/* EVENTS TAB */}
        {activeTab === "events" && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="settings-max-past"
                className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5"
              >
                Past Chronicles Cap (`chronicles.maxPast`, 0–12)
              </label>
              <input
                id="settings-max-past"
                type="number"
                min={0}
                max={12}
                step={1}
                value={maxPast}
                onChange={(e) => setMaxPast(e.target.value)}
                className="w-40 px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
              />
              <p className="text-[11px] text-afreqa-silver-mid mt-1.5">
                Only the newest N past published events appear publicly in Past Chronicles, event
                pages, ICS feeds, and sitemap.xml.
              </p>
            </div>

            <label className="flex items-start gap-3 p-4 rounded-xl bg-black/30 border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={communityEnabled}
                onChange={(e) => setCommunityEnabled(e.target.checked)}
                className="mt-0.5 rounded border-white/20 bg-black text-afreqa-teal focus:ring-afreqa-teal"
              />
              <div>
                <div className="text-xs font-mono font-bold uppercase text-white">
                  Enable &ldquo;EDM Events This Week&rdquo; (`community.enabled`)
                </div>
                <p className="text-[11px] text-afreqa-silver-mid mt-1">
                  Shows third-party community listings for the next 7 days on `/`, `/events`, and
                  `/this-week`.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-xl bg-black/30 border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={excludeAfreqaNights}
                onChange={(e) => setExcludeAfreqaNights(e.target.checked)}
                className="mt-0.5 rounded border-white/20 bg-black text-afreqa-teal focus:ring-afreqa-teal"
              />
              <div>
                <div className="text-xs font-mono font-bold uppercase text-white">
                  Hide Listings on Afreqa Event Nights (`community.excludeAfreqaNights`)
                </div>
                <p className="text-[11px] text-afreqa-silver-mid mt-1">
                  Hides only community listings that start on the same Nairobi night as a published
                  Afreqa event.
                </p>
              </div>
            </label>
          </div>
        )}

        {/* MUSIC TAB */}
        {activeTab === "music" && (
          <div className="space-y-4">
            <label className="flex items-start gap-3 p-4 rounded-xl bg-black/30 border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={pastPicksVisible}
                onChange={(e) => setPastPicksVisible(e.target.checked)}
                className="mt-0.5 rounded border-white/20 bg-black text-afreqa-teal focus:ring-afreqa-teal"
              />
              <div>
                <div className="text-xs font-mono font-bold uppercase text-white">
                  Show Past Picks on /music (`music.pastPicksVisible`)
                </div>
                <p className="text-[11px] text-afreqa-silver-mid mt-1">
                  Displays up to 8 previous published Track of the Week picks below the current
                  featured track on `/music`.
                </p>
              </div>
            </label>
          </div>
        )}

        {/* GALLERY TAB */}
        {activeTab === "gallery" && (
          <div className="space-y-4">
            <label className="flex items-start gap-3 p-4 rounded-xl bg-black/30 border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={featuredVideoEnabled}
                onChange={(e) => setFeaturedVideoEnabled(e.target.checked)}
                className="mt-0.5 rounded border-white/20 bg-black text-afreqa-teal focus:ring-afreqa-teal"
              />
              <div>
                <div className="text-xs font-mono font-bold uppercase text-white">
                  Enable Featured Video on /gallery (`gallery.featuredVideoEnabled`)
                </div>
                <p className="text-[11px] text-afreqa-silver-mid mt-1">
                  Hidden by default. Renders only when enabled AND a valid YouTube or Vimeo link is
                  configured below.
                </p>
              </div>
            </label>

            <div>
              <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                Featured Video URL (`gallery.featuredVideoUrl`)
              </label>
              <input
                type="url"
                value={featuredVideoUrl}
                onChange={(e) => setFeaturedVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                Featured Video Title (`gallery.featuredVideoTitle`, max 120 chars)
              </label>
              <input
                type="text"
                maxLength={120}
                value={featuredVideoTitle}
                onChange={(e) => setFeaturedVideoTitle(e.target.value)}
                placeholder="e.g. AFREQA Aftermovie"
                className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
              />
            </div>
          </div>
        )}

        {/* SEASONAL TAB (gated by SEASONAL_THEME_ADMIN_UI=true + SUPER_ADMIN) */}
        {seasonalUiEnabled && activeTab === "seasonal" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  Mode (`theme.mode`)
                </label>
                <select
                  value={themeMode}
                  onChange={(e) =>
                    setThemeMode(
                      e.target.value === "on" || e.target.value === "off"
                        ? e.target.value
                        : "auto",
                    )
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                >
                  <option value="auto">Auto (scheduled window)</option>
                  <option value="on">Force On</option>
                  <option value="off">Force Off</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  Theme (`theme.season`)
                </label>
                <select
                  value={themeSeason}
                  onChange={(e) => setThemeSeason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                >
                  {seasonalOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  Starts At (`theme.startsAt`)
                </label>
                <input
                  type="text"
                  value={themeStartsAt}
                  onChange={(e) => setThemeStartsAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
                  Ends At (`theme.endsAt`)
                </label>
                <input
                  type="text"
                  value={themeEndsAt}
                  onChange={(e) => setThemeEndsAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
                />
              </div>
            </div>
          </div>
        )}

        <div aria-live="polite">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

          {saved && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Settings saved and public pages revalidated.</span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider hover:opacity-90 transition disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </form>

      {/* Mail Transport Test */}
      {activeTab === "email" && (
        <div className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-afreqa-teal/10 text-afreqa-teal">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-afreqa-chrome-high">
                Mail Delivery Diagnostic
              </h2>
              <p className="text-xs text-afreqa-silver-mid font-mono">
                Sends a real test email to your logged-in address ({adminEmail})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSendTestEmail}
            disabled={testingEmail}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs uppercase tracking-wider transition disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{testingEmail ? "Sending..." : "Send Test Email to Myself"}</span>
          </button>

          <div aria-live="polite">
            {testResult && (
              <div
                className={`p-3 rounded-xl border text-xs font-mono ${
                  testResult.ok
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                }`}
              >
                {testResult.text}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
