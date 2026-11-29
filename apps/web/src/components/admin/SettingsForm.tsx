"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, CheckCircle2, Sliders } from "lucide-react";

interface SettingsFormProps {
  initialMaxPast: number;
  initialCommunityEnabled: boolean;
}

export function SettingsForm({
  initialMaxPast,
  initialCommunityEnabled,
}: SettingsFormProps) {
  const router = useRouter();
  const [maxPast, setMaxPast] = useState(String(initialMaxPast));
  const [communityEnabled, setCommunityEnabled] = useState(initialCommunityEnabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxPast: Number(maxPast),
          communityEnabled,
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

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-xl rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 p-6 space-y-6"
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
        <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
          Past Chronicles Cap (`chronicles.maxPast`, 0–12)
        </label>
        <input
          type="number"
          min={0}
          max={12}
          step={1}
          value={maxPast}
          onChange={(e) => setMaxPast(e.target.value)}
          required
          className="w-40 px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm font-mono focus:outline-none focus:border-afreqa-teal"
        />
        <p className="text-[11px] text-afreqa-silver-mid mt-1.5">
          Only the newest N past published events appear publicly in Past Chronicles, event pages,
          ICS feeds, and sitemap.xml. Older events remain in the database and reappear if raised.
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
            Enable &ldquo;EDM Events This Weekend&rdquo; (`community.enabled`)
          </div>
          <p className="text-[11px] text-afreqa-silver-mid mt-1">
            Displays third-party community weekend listings on `/` and `/events` whenever no
            published Afreqa event overlaps that weekend window.
          </p>
        </div>
      </label>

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

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider hover:opacity-90 transition disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? "Saving..." : "Save Settings"}</span>
      </button>
    </form>
  );
}
