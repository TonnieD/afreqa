"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { extractGoogleDriveFolderId } from "@afreqa/core/events";
import { Plus, Edit2, Trash2, FolderHeart, X, ExternalLink } from "lucide-react";
import { AdminConfirmModal } from "@/components/admin/AdminConfirmModal";

export interface AlbumRow {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  coverUrl: string | null;
  photosUrl: string | null;
  eventId: string | null;
  visibility: "DRAFT" | "PUBLISHED";
  mediaCount: number;
}

interface EventOption {
  id: string;
  title: string;
}

interface AlbumManagerProps {
  initialAlbums: AlbumRow[];
  events: EventOption[];
}

const EMPTY_ALBUM = {
  title: "",
  slug: "",
  description: "",
  coverUrl: "",
  photosUrl: "",
  eventId: "",
  visibility: "DRAFT" as "DRAFT" | "PUBLISHED",
};

export function AlbumManager({ initialAlbums, events }: AlbumManagerProps) {
  const router = useRouter();
  const [albums, setAlbums] = useState<AlbumRow[]>(initialAlbums);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ALBUM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AlbumRow | null>(null);

  const driveId = form.photosUrl.trim() ? extractGoogleDriveFolderId(form.photosUrl) : null;
  const hasInvalidDriveLink = Boolean(form.photosUrl.trim()) && !driveId;

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_ALBUM);
    setError(null);
    setShowForm(true);
  };

  const openEdit = (alb: AlbumRow) => {
    setEditingId(alb.id);
    setForm({
      title: alb.title,
      slug: alb.slug,
      description: alb.description || "",
      coverUrl: alb.coverUrl || "",
      photosUrl: alb.photosUrl || "",
      eventId: alb.eventId || "",
      visibility: alb.visibility,
    });
    setError(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const url = editingId
        ? `/api/admin/gallery/albums/${editingId}`
        : "/api/admin/gallery/albums";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          eventId: form.eventId || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to save album");
        return;
      }

      if (editingId) {
        setAlbums((prev) =>
          prev.map((a) => (a.id === editingId ? { ...a, ...data } : a)),
        );
      } else {
        setAlbums((prev) => [...prev, { ...data, mediaCount: 0 }]);
      }
      setShowForm(false);
      router.refresh();
    } catch {
      setError("Network error while saving album");
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/gallery/albums/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      setAlbums((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    }
  };

  return (
    <div className="rounded-2xl bg-afreqa-void border border-afreqa-chrome-high/10 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <h2 className="font-display font-bold text-lg text-afreqa-chrome-high flex items-center gap-2">
            <FolderHeart className="w-4 h-4 text-pink-400" />
            <span>Gallery Albums &amp; Google Drive Embeds</span>
          </h2>
          <p className="text-xs text-afreqa-silver-mid mt-0.5">
            Albums can display uploaded Blob photos, an embedded Google Drive folder, or both.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>New Album</span>
        </button>
      </div>

      {showForm && (
        <form noValidate onSubmit={handleSave} className="p-5 rounded-xl bg-black/40 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white">
              {editingId ? "Edit Album" : "Create Album"}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Slug *</label>
              <input
                type="text"
                required
                placeholder="halloween-alloy"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Linked Event (optional)</label>
              <select
                value={form.eventId}
                onChange={(e) => setForm({ ...form, eventId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              >
                <option value="">Standalone Archive Album</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Visibility</label>
              <select
                value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value as "DRAFT" | "PUBLISHED" })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Google Drive Folder Link (optional)
              </label>
              <input
                type="url"
                placeholder="https://drive.google.com/drive/folders/..."
                value={form.photosUrl}
                onChange={(e) => setForm({ ...form, photosUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white font-mono"
              />
              {driveId && (
                <p className="text-[11px] text-emerald-400 font-mono mt-1">
                  Extracted Drive Folder ID: <strong>{driveId}</strong>
                </p>
              )}
              {hasInvalidDriveLink && (
                <p className="text-[11px] text-red-400 font-mono mt-1">
                  Invalid Google Drive folder URL. Expected https://drive.google.com/drive/folders/&lt;ID&gt;.
                </p>
              )}
              <p className="text-[11px] text-zinc-400 mt-1">
                The Google Drive folder must be shared as &ldquo;Anyone with the link&rdquo; so the embedded grid loads publicly.
              </p>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Cover Image Path / URL</label>
              <input
                type="text"
                placeholder="static:/images/afreqa-halloween-alloy.jpg"
                value={form.coverUrl}
                onChange={(e) => setForm({ ...form, coverUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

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
              disabled={saving || hasInvalidDriveLink}
              className="px-5 py-2 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Save Album" : "Create Album"}
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-white/5">
        {albums.map((alb) => (
          <div key={alb.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm">{alb.title}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    alb.visibility === "PUBLISHED"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-zinc-700 text-zinc-300"
                  }`}
                >
                  {alb.visibility}
                </span>
              </div>
              <div className="font-mono text-[11px] text-zinc-400 mt-0.5">
                /gallery/{alb.slug} • {alb.mediaCount} uploaded photos
                {alb.photosUrl ? " • Drive Folder Linked" : ""}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={`/gallery/${alb.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                title="View album"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => openEdit(alb)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                title="Edit album"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(alb)}
                className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                title="Delete album"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <AdminConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Album"
        description={`Delete album "${deleteTarget?.title || ""}"? Uploaded photos inside will also be unlinked/removed.`}
        confirmText="Delete Album"
        variant="danger"
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
