"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  formatNairobiDateTimeInput,
  formatNairobiDate,
  getCommunityEventEndTime,
  getNairobiWeekendWindow,
} from "@afreqa/core/events";
import { Plus, Copy, Trash2, Edit2, Eye, EyeOff, ExternalLink, X } from "lucide-react";

export interface CommunityEventRow {
  id: string;
  title: string;
  organiser: string;
  venueName: string;
  area: string;
  startsAt: string;
  endsAt: string | null;
  genres: string | null;
  priceNote: string | null;
  linkUrl: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}

interface CommunityManagerProps {
  initialListings: CommunityEventRow[];
  communityEnabled: boolean;
}

type TabKey = "weekend" | "upcoming" | "past";

const EMPTY_FORM = {
  title: "",
  organiser: "",
  venueName: "",
  area: "",
  startsAt: "",
  endsAt: "",
  genres: "",
  priceNote: "",
  linkUrl: "",
  status: "DRAFT" as "DRAFT" | "PUBLISHED",
};

export function CommunityManager({
  initialListings,
  communityEnabled,
}: CommunityManagerProps) {
  const router = useRouter();
  const [listings, setListings] = useState<CommunityEventRow[]>(initialListings);
  const [tab, setTab] = useState<TabKey>("weekend");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeletePast, setConfirmDeletePast] = useState(false);

  const now = useMemo(() => new Date(), [listings]);
  const window = useMemo(() => getNairobiWeekendWindow(now), [now]);

  const categorized = useMemo(() => {
    const weekend: CommunityEventRow[] = [];
    const upcoming: CommunityEventRow[] = [];
    const past: CommunityEventRow[] = [];

    for (const item of listings) {
      const startMs = new Date(item.startsAt).getTime();
      const endMs = getCommunityEventEndTime(item).getTime();
      if (endMs <= now.getTime()) {
        past.push(item);
      } else if (startMs >= window.start.getTime() && startMs <= window.end.getTime()) {
        weekend.push(item);
      } else {
        upcoming.push(item);
      }
    }
    return { weekend, upcoming, past: past.reverse() };
  }, [listings, now, window]);

  const activeRows = categorized[tab];

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setShowForm(true);
  };

  const openEdit = (item: CommunityEventRow) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      organiser: item.organiser,
      venueName: item.venueName,
      area: item.area,
      startsAt: formatNairobiDateTimeInput(item.startsAt),
      endsAt: item.endsAt ? formatNairobiDateTimeInput(item.endsAt) : "",
      genres: item.genres || "",
      priceNote: item.priceNote || "",
      linkUrl: item.linkUrl,
      status: item.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    });
    setError(null);
    setShowForm(true);
  };

  const openDuplicate = (item: CommunityEventRow) => {
    setEditingId(null);
    setForm({
      title: `${item.title} (Copy)`.slice(0, 120),
      organiser: item.organiser,
      venueName: item.venueName,
      area: item.area,
      startsAt: formatNairobiDateTimeInput(item.startsAt),
      endsAt: item.endsAt ? formatNairobiDateTimeInput(item.endsAt) : "",
      genres: item.genres || "",
      priceNote: item.priceNote || "",
      linkUrl: item.linkUrl,
      status: "DRAFT",
    });
    setError(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const url = editingId ? `/api/admin/community/${editingId}` : "/api/admin/community";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to save listing");
        return;
      }

      if (editingId) {
        setListings((prev) => prev.map((r) => (r.id === editingId ? data : r)));
      } else {
        setListings((prev) => [...prev, data]);
      }
      setShowForm(false);
      router.refresh();
    } catch {
      setError("Network error while saving listing");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item: CommunityEventRow) => {
    const nextStatus = item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/community/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const updated = await res.json();
      setListings((prev) => prev.map((r) => (r.id === item.id ? updated : r)));
      router.refresh();
    }
  };

  const handleDelete = async (item: CommunityEventRow) => {
    if (!windowConfirm(`Delete "${item.title}"?`)) return;
    const res = await fetch(`/api/admin/community/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      setListings((prev) => prev.filter((r) => r.id !== item.id));
      router.refresh();
    }
  };

  const windowConfirm = (msg: string) => globalThis.confirm(msg);

  const handleDeleteAllPast = async () => {
    const res = await fetch("/api/admin/community", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmDeleteAllPast: true }),
    });
    if (res.ok) {
      const pastIds = new Set(categorized.past.map((p) => p.id));
      setListings((prev) => prev.filter((r) => !pastIds.has(r.id)));
      setConfirmDeletePast(false);
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      {!communityEnabled && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 font-mono">
          Note: `community.enabled` is currently false in Site Settings. Listings are hidden on the public site.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(
            [
              ["weekend", `This weekend (${categorized.weekend.length})`],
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

        <div className="flex items-center gap-2">
          {tab === "past" && categorized.past.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmDeletePast(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-mono font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete all past</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            <span>Add Listing</span>
          </button>
        </div>
      </div>

      {confirmDeletePast && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-red-200">
            Permanently delete all <strong>{categorized.past.length}</strong> past community listings? This action will be recorded in the audit log.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDeletePast(false)}
              className="px-3 py-1.5 rounded-lg bg-white/10 text-xs text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteAllPast}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-xs font-bold text-white"
            >
              Confirm Delete All Past
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-afreqa-stage/80 border border-white/10 p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h2 className="font-display font-bold text-base text-white">
              {editingId ? "Edit Community Listing" : "New Community Listing"}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Title (max 120) *</label>
              <input
                type="text"
                maxLength={120}
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Organiser (max 80) *</label>
              <input
                type="text"
                maxLength={80}
                required
                value={form.organiser}
                onChange={(e) => setForm({ ...form, organiser: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Venue Name *</label>
              <input
                type="text"
                maxLength={120}
                required
                value={form.venueName}
                onChange={(e) => setForm({ ...form, venueName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Area *</label>
              <input
                type="text"
                maxLength={80}
                required
                placeholder="Westlands"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Starts At (Nairobi) *</label>
              <input
                type="datetime-local"
                required
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Ends At (Nairobi, optional — defaults +8h)</label>
              <input
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Genres (short text)</label>
              <input
                type="text"
                maxLength={120}
                placeholder="Melodic Techno, Afro House"
                value={form.genres}
                onChange={(e) => setForm({ ...form, genres: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Price Note (short text)</label>
              <input
                type="text"
                maxLength={80}
                placeholder="KES 1,000 / Free before 10pm"
                value={form.priceNote}
                onChange={(e) => setForm({ ...form, priceNote: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Event / Ticket Link (https:// only) *</label>
              <input
                type="url"
                required
                placeholder="https://..."
                value={form.linkUrl}
                onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as "DRAFT" | "PUBLISHED" })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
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
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Listing"}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 divide-y divide-white/5">
        {activeRows.length === 0 ? (
          <div className="py-12 text-center text-xs font-mono text-zinc-400">
            No listings in this tab.
          </div>
        ) : (
          activeRows.map((item) => (
            <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-white">{item.title}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      item.status === "PUBLISHED"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-zinc-700/60 text-zinc-300"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="text-xs font-mono text-zinc-400">
                  {formatNairobiDate(item.startsAt, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  })}{" "}
                  • {item.venueName} ({item.area}) • By {item.organiser}
                </div>
                {(item.genres || item.priceNote) && (
                  <div className="text-[11px] text-zinc-400">
                    {[item.genres, item.priceNote].filter(Boolean).join(" • ")}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={item.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title="Open link"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(item)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title={item.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                >
                  {item.status === "PUBLISHED" ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openDuplicate(item)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title="Duplicate"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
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
    </div>
  );
}
