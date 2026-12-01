"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  formatNairobiDate,
  formatNairobiDateTimeInput,
} from "@afreqa/core/events";
import {
  getNextMondayNairobiInput,
  parseTrackSourceUrl,
  selectCurrentTrackPick,
  type TrackProviderName,
} from "@afreqa/core/music";
import { Plus, Copy, Trash2, Edit2, Eye, EyeOff, ExternalLink, X } from "lucide-react";
import { AdminConfirmModal } from "@/components/admin/AdminConfirmModal";

export interface TrackRow {
  id: string;
  title: string;
  artist: string;
  provider: TrackProviderName;
  sourceUrl: string;
  embedId: string;
  note: string | null;
  coverUrl: string | null;
  startsAt: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}

interface TrackOfTheWeekManagerProps {
  initialTracks: TrackRow[];
}

type TabKey = "current" | "upcoming" | "past";

export function TrackOfTheWeekManager({ initialTracks }: TrackOfTheWeekManagerProps) {
  const router = useRouter();
  const [tracks, setTracks] = useState<TrackRow[]>(initialTracks);
  const [tab, setTab] = useState<TabKey>("current");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<TrackRow | null>(null);

  const [form, setForm] = useState({
    title: "",
    artist: "",
    provider: "SPOTIFY" as TrackProviderName,
    sourceUrl: "",
    note: "",
    coverUrl: "",
    startsAt: getNextMondayNairobiInput(),
    status: "DRAFT" as "DRAFT" | "PUBLISHED",
  });

  const now = useMemo(() => new Date(), [tracks]);
  const currentPick = useMemo(() => selectCurrentTrackPick(tracks, now), [tracks, now]);

  const categorized = useMemo(() => {
    const current: TrackRow[] = [];
    const upcoming: TrackRow[] = [];
    const past: TrackRow[] = [];

    for (const t of tracks) {
      const startMs = new Date(t.startsAt).getTime();
      if (currentPick && t.id === currentPick.id) {
        current.push(t);
      } else if (startMs > now.getTime()) {
        upcoming.push(t);
      } else {
        past.push(t);
      }
    }
    return { current, upcoming, past };
  }, [tracks, currentPick, now]);

  const parsedPreview = useMemo(
    () => parseTrackSourceUrl(form.provider, form.sourceUrl),
    [form.provider, form.sourceUrl],
  );

  const openNew = () => {
    setEditingId(null);
    setForm({
      title: "",
      artist: "",
      provider: "SPOTIFY",
      sourceUrl: "",
      note: "",
      coverUrl: "",
      startsAt: getNextMondayNairobiInput(),
      status: "DRAFT",
    });
    setError(null);
    setFieldErrors({});
    setShowForm(true);
  };

  const openEdit = (t: TrackRow) => {
    setEditingId(t.id);
    setForm({
      title: t.title,
      artist: t.artist,
      provider: t.provider,
      sourceUrl: t.sourceUrl,
      note: t.note || "",
      coverUrl: t.coverUrl || "",
      startsAt: formatNairobiDateTimeInput(t.startsAt),
      status: t.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    });
    setError(null);
    setFieldErrors({});
    setShowForm(true);
  };

  const openDuplicate = (t: TrackRow) => {
    setEditingId(null);
    setForm({
      title: `${t.title} (Copy)`.slice(0, 120),
      artist: t.artist,
      provider: t.provider,
      sourceUrl: t.sourceUrl,
      note: t.note || "",
      coverUrl: t.coverUrl || "",
      startsAt: getNextMondayNairobiInput(),
      status: "DRAFT",
    });
    setError(null);
    setFieldErrors({});
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = "Title is required.";
    if (!form.artist.trim()) errs.artist = "Artist is required.";
    if (!parsedPreview.ok) errs.sourceUrl = parsedPreview.error;
    if (!form.startsAt.trim()) errs.startsAt = "Start date/time is required.";
    setFieldErrors(errs);

    if (Object.keys(errs).length > 0) {
      const firstKey = Object.keys(errs)[0];
      document.getElementById(`track-${firstKey}`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/api/admin/tracks/${editingId}` : "/api/admin/tracks";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to save track pick");
        return;
      }

      if (editingId) {
        setTracks((prev) => prev.map((r) => (r.id === editingId ? data : r)));
      } else {
        setTracks((prev) => [data, ...prev]);
      }
      setShowForm(false);
      router.refresh();
    } catch {
      setError("Network error while saving track pick");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (t: TrackRow) => {
    const nextStatus = t.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/tracks/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const updated = await res.json();
      setTracks((prev) => prev.map((r) => (r.id === t.id ? updated : r)));
      router.refresh();
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/tracks/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      setTracks((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    }
  };

  const activeRows = categorized[tab];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(
            [
              ["current", `Current (${categorized.current.length})`],
              ["upcoming", `Upcoming (${categorized.upcoming.length})`],
              ["past", `Past (${categorized.past.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition ${
                tab === key
                  ? "bg-afreqa-teal text-afreqa-shadow"
                  : "bg-white/5 text-afreqa-silver hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>Add Track Pick</span>
        </button>
      </div>

      {showForm && (
        <form
          noValidate
          onSubmit={handleSave}
          className="rounded-2xl bg-afreqa-stage/80 border border-white/10 p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h2 className="font-display font-bold text-base text-white">
              {editingId ? "Edit Track of the Week" : "New Track of the Week"}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="track-title" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Title (max 120) *
              </label>
              <input
                id="track-title"
                type="text"
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? "track-title-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
              {fieldErrors.title && (
                <p id="track-title-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.title}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="track-artist" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Artist (max 120) *
              </label>
              <input
                id="track-artist"
                type="text"
                maxLength={120}
                value={form.artist}
                onChange={(e) => setForm({ ...form, artist: e.target.value })}
                aria-invalid={Boolean(fieldErrors.artist)}
                aria-describedby={fieldErrors.artist ? "track-artist-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
              {fieldErrors.artist && (
                <p id="track-artist-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.artist}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="track-provider" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Provider *
              </label>
              <select
                id="track-provider"
                value={form.provider}
                onChange={(e) =>
                  setForm({ ...form, provider: e.target.value as TrackProviderName })
                }
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              >
                <option value="SPOTIFY">Spotify</option>
                <option value="SOUNDCLOUD">SoundCloud</option>
                <option value="YOUTUBE">YouTube</option>
              </select>
            </div>
            <div>
              <label htmlFor="track-sourceUrl" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Full Track Link (https://) *
              </label>
              <input
                id="track-sourceUrl"
                type="url"
                placeholder="https://open.spotify.com/track/..."
                value={form.sourceUrl}
                onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                aria-invalid={Boolean(fieldErrors.sourceUrl)}
                aria-describedby={fieldErrors.sourceUrl ? "track-sourceUrl-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
              {fieldErrors.sourceUrl && (
                <p id="track-sourceUrl-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.sourceUrl}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="track-startsAt" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Starts At (Nairobi EAT) *
              </label>
              <input
                id="track-startsAt"
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                aria-invalid={Boolean(fieldErrors.startsAt)}
                aria-describedby={fieldErrors.startsAt ? "track-startsAt-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
              {fieldErrors.startsAt && (
                <p id="track-startsAt-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.startsAt}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="track-status" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Status
              </label>
              <select
                id="track-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as "DRAFT" | "PUBLISHED" })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="track-note" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Curator Note (optional, max 280 chars)
              </label>
              <textarea
                id="track-note"
                rows={2}
                maxLength={280}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="track-coverUrl" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Cover Image (optional Blob/static key or https:// URL)
              </label>
              <input
                id="track-coverUrl"
                type="text"
                value={form.coverUrl}
                onChange={(e) => setForm({ ...form, coverUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
            </div>
          </div>

          {parsedPreview.ok && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-[11px] font-mono text-emerald-400">
                Embed Preview (ID: {parsedPreview.value.embedId})
              </div>
              <iframe
                title="Track preview"
                src={parsedPreview.value.embedUrl}
                width="100%"
                height={form.provider === "YOUTUBE" ? 220 : 152}
                loading="lazy"
                referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
                className="w-full rounded-xl border border-white/10 bg-black"
              />
            </div>
          )}

          <div aria-live="polite">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {error}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl bg-white/5 text-xs text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Pick"}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 divide-y divide-white/5">
        {activeRows.length === 0 ? (
          <div className="py-12 text-center text-xs font-mono text-zinc-400">
            No track picks in this tab.
          </div>
        ) : (
          activeRows.map((t) => (
            <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-white">
                    {t.title} — {t.artist}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-zinc-300">
                    {t.provider}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      t.status === "PUBLISHED"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-zinc-700/60 text-zinc-300"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <div className="text-xs font-mono text-zinc-400">
                  Starts:{" "}
                  {formatNairobiDate(t.startsAt, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  })}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={t.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title="Open source link"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(t)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title={t.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                >
                  {t.status === "PUBLISHED" ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => openDuplicate(t)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title="Duplicate"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(t)}
                  className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <AdminConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Track Pick"
        description={`Delete "${deleteTarget?.title || ""}" by ${deleteTarget?.artist || ""}?`}
        confirmText="Delete Pick"
        variant="danger"
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
