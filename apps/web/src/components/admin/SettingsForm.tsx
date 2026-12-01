"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, CheckCircle2, Sliders, Mail, Send } from "lucide-react";

interface SettingsFormProps {
  adminEmail: string;
  initialMaxPast: number;
  initialCommunityEnabled: boolean;
  initialExcludeAfreqaNights: boolean;
  initialWelcomeEnabled: boolean;
  initialAdminNotifyMode: "immediate" | "daily-digest";
}

export function SettingsForm({
  adminEmail,
  initialMaxPast,
  initialCommunityEnabled,
  initialExcludeAfreqaNights,
  initialWelcomeEnabled,
  initialAdminNotifyMode,
}: SettingsFormProps) {
  const router = useRouter();
  const [maxPast, setMaxPast] = useState(String(initialMaxPast));
  const [communityEnabled, setCommunityEnabled] = useState(initialCommunityEnabled);
  const [excludeAfreqaNights, setExcludeAfreqaNights] = useState(initialExcludeAfreqaNights);
  const [welcomeEnabled, setWelcomeEnabled] = useState(initialWelcomeEnabled);
  const [adminNotifyMode, setAdminNotifyMode] = useState<"immediate" | "daily-digest">(
    initialAdminNotifyMode,
  );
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
    <div className="space-y-6 max-w-2xl">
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
              Site Configuration
            </h2>
            <p className="text-xs text-afreqa-silver-mid font-mono">
              Changes revalidate public ISR pages automatically
            </p>
          </div>
        </div>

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
    </div>
  );
}
