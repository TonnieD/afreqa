"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, CheckCircle2, UserCheck } from "lucide-react";

interface ProfileFormProps {
  initialName: string;
  email: string;
  role: string;
  isUnset: boolean;
}

export function ProfileForm({ initialName, email, role, isUnset }: ProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(isUnset ? "" : initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to update display name");
      } else {
        setSaved(true);
        router.refresh();
      }
    } catch {
      setError("Network error while saving display name");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-xl rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 p-6 space-y-5"
    >
      <div className="flex items-center gap-3 pb-4 border-b border-white/10">
        <div className="p-2.5 rounded-xl bg-afreqa-teal/10 text-afreqa-teal">
          <UserCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display font-bold text-base text-afreqa-chrome-high">
            Admin Display Profile
          </h2>
          <p className="text-xs text-afreqa-silver-mid font-mono">
            {email} • {role}
          </p>
        </div>
      </div>

      <div>
        <label className="block text-xs font-mono uppercase text-afreqa-silver-mid mb-1.5">
          Display Name (1–80 characters)
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          required
          placeholder="e.g. Tonnie"
          className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/20 text-white text-sm focus:outline-none focus:border-afreqa-teal"
        />
        <p className="text-[11px] text-afreqa-silver-mid mt-1.5">
          Shown in your dashboard greeting and admin sidebar. Control characters are stripped.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
          {error}
        </div>
      )}

      {saved && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Display name updated.</span>
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider hover:opacity-90 transition disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? "Saving..." : "Save Display Name"}</span>
      </button>
    </form>
  );
}
