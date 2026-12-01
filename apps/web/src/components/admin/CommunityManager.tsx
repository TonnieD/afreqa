"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  formatNairobiDateTimeInput,
  formatNairobiDate,
  getCommunityEventEndTime,
  getNairobiThisWeekWindow,
} from "@afreqa/core/events";
import { Plus, Copy, Trash2, Edit2, Eye, EyeOff, ExternalLink, X } from "lucide-react";
import { AdminConfirmModal } from "@/components/admin/AdminConfirmModal";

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
  headliner: string | null;
  performers: string[];
  ticketUrl: string | null;
  infoUrl: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}

interface CommunityManagerProps {
  initialListings: CommunityEventRow[];
  communityEnabled: boolean;
}

type TabKey = "thisWeek" | "upcoming" | "past";

const EMPTY_FORM = {
  title: "",
  organiser: "",
  venueName: "",
  area: "",
  startsAt: "",
  endsAt: "",
  genres: "",
  priceNote: "",
  headliner: "",
  performersText: "",
  ticketUrl: "",
  infoUrl: "",
  status: "DRAFT" as "DRAFT" | "PUBLISHED",
};

export function CommunityManager({
  initialListings,
  communityEnabled,
}: CommunityManagerProps) {
  const router = useRouter();
  const [listings, setListings] = useState<CommunityEventRow[]>(initialListings);
  const [tab, setTab] = useState<TabKey>("thisWeek");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmDeletePast, setConfirmDeletePast] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CommunityEventRow | null>(null);

  const now = useMemo(() => new Date(), [listings]);
  const window = useMemo(() => getNairobiThisWeekWindow(now), [now]);

  const categorized = useMemo(() => {
    const thisWeek: CommunityEventRow[] = [];
    const upcoming: CommunityEventRow[] = [];
    const past: CommunityEventRow[] = [];

    for (const item of listings) {
      const startMs = new Date(item.startsAt).getTime();
      const endMs = getCommunityEventEndTime(item).getTime();
      if (endMs <= now.getTime()) {
        past.push(item);
      } else if (startMs >= window.start.getTime() && startMs <= window.end.getTime()) {
        thisWeek.push(item);
      } else {
        upcoming.push(item);
      }
    }
    return { thisWeek, upcoming, past: past.reverse() };
  }, [listings, now, window]);

  const activeRows = categorized[tab];

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setFieldErrors({});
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
      headliner: item.headliner || "",
      performersText: (item.performers || []).join(", "),
      ticketUrl: item.ticketUrl || "",
      infoUrl: item.infoUrl || "",
      status: item.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    });
    setError(null);
    setFieldErrors({});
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
      headliner: item.headliner || "",
      performersText: (item.performers || []).join(", "),
      ticketUrl: item.ticketUrl || "",
      infoUrl: item.infoUrl || "",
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
    if (!form.venueName.trim()) errs.venueName = "Venue name is required.";
    if (!form.startsAt.trim()) errs.startsAt = "Start date/time is required.";
    setFieldErrors(errs);

    if (Object.keys(errs).length > 0) {
      const firstKey = Object.keys(errs)[0];
      document.getElementById(`community-${firstKey}`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/api/admin/community/${editingId}` : "/api/admin/community";
      const method = editingId ? "PATCH" : "POST";
      const performers = form.performersText
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 6);

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          organiser: form.organiser,
          venueName: form.venueName,
          area: form.area,
          startsAt: form.startsAt,
          endsAt: form.endsAt,
          genres: form.genres,
          priceNote: form.priceNote,
          headliner: form.headliner,
          performers,
          ticketUrl: form.ticketUrl,
          infoUrl: form.infoUrl,
          status: form.status,
        }),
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

  const executeDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/community/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      setListings((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    }
  };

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
              ["thisWeek", `This week (${categorized.thisWeek.length})`],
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

      {showForm && (
        <form
          noValidate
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
              <label htmlFor="community-title" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Title (max 120) *
              </label>
              <input
                id="community-title"
                type="text"
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? "community-title-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
              {fieldErrors.title && (
                <p id="community-title-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.title}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="community-organiser" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Organiser (max 80, optional)
              </label>
              <input
                id="community-organiser"
                type="text"
                maxLength={80}
                value={form.organiser}
                onChange={(e) => setForm({ ...form, organiser: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="community-venueName" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Venue Name *
              </label>
              <input
                id="community-venueName"
                type="text"
                maxLength={120}
                value={form.venueName}
                onChange={(e) => setForm({ ...form, venueName: e.target.value })}
                aria-invalid={Boolean(fieldErrors.venueName)}
                aria-describedby={fieldErrors.venueName ? "community-venueName-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
              {fieldErrors.venueName && (
                <p id="community-venueName-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.venueName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="community-area" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Area (optional)
              </label>
              <input
                id="community-area"
                type="text"
                maxLength={80}
                placeholder="Westlands"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="community-startsAt" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Starts At (Nairobi) *
              </label>
              <input
                id="community-startsAt"
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                aria-invalid={Boolean(fieldErrors.startsAt)}
                aria-describedby={fieldErrors.startsAt ? "community-startsAt-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
              {fieldErrors.startsAt && (
                <p id="community-startsAt-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.startsAt}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="community-endsAt" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Ends At (Nairobi, optional — defaults +8h)
              </label>
              <input
                id="community-endsAt"
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label htmlFor="community-headliner" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Headliner (max 60, optional)
              </label>
              <input
                id="community-headliner"
                type="text"
                maxLength={60}
                value={form.headliner}
                onChange={(e) => setForm({ ...form, headliner: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="community-performers" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Performers (comma-separated, max 6)
              </label>
              <input
                id="community-performers"
                type="text"
                placeholder="DJ A, DJ B, DJ C"
                value={form.performersText}
                onChange={(e) => setForm({ ...form, performersText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="community-genres" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Genres (optional)
              </label>
              <input
                id="community-genres"
                type="text"
                maxLength={120}
                placeholder="Melodic Techno, Afro House"
                value={form.genres}
                onChange={(e) => setForm({ ...form, genres: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="community-priceNote" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Price Note (optional)
              </label>
              <input
                id="community-priceNote"
                type="text"
                maxLength={80}
                placeholder="Free entry / KES 1,000"
                value={form.priceNote}
                onChange={(e) => setForm({ ...form, priceNote: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="community-ticketUrl" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Ticket URL (optional, https:// only)
              </label>
              <input
                id="community-ticketUrl"
                type="url"
                placeholder="https://..."
                value={form.ticketUrl}
                onChange={(e) => setForm({ ...form, ticketUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label htmlFor="community-infoUrl" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                More Info URL (optional, https:// only)
              </label>
              <input
                id="community-infoUrl"
                type="url"
                placeholder="https://instagram.com/..."
                value={form.infoUrl}
                onChange={(e) => setForm({ ...form, infoUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label htmlFor="community-status" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Status
              </label>
              <select
                id="community-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as "DRAFT" | "PUBLISHED" })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
            </div>
          </div>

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
          activeRows.map((item) => {
            const primaryLink = item.ticketUrl || item.infoUrl;
            return (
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
                    • {item.venueName}
                    {item.area ? ` (${item.area})` : ""}
                    {item.organiser ? ` • By ${item.organiser}` : ""}
                  </div>
                  {(item.headliner || item.genres || item.priceNote) && (
                    <div className="text-[11px] text-zinc-400">
                      {[item.headliner ? `Headliner: ${item.headliner}` : null, item.genres, item.priceNote]
                        .filter(Boolean)
                        .join(" • ")}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {primaryLink && (
                    <a
                      href={primaryLink}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                      title="Open link"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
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
                    onClick={() => setDeleteTarget(item)}
                    className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <AdminConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Community Listing"
        description={`Permanently delete "${deleteTarget?.title || ""}"?`}
        confirmText="Delete Listing"
        variant="danger"
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AdminConfirmModal
        isOpen={confirmDeletePast}
        title="Delete All Past Listings"
        description={`Permanently delete all ${categorized.past.length} past community listings? This action will be recorded in the audit log.`}
        confirmText="Delete All Past"
        variant="danger"
        onConfirm={handleDeleteAllPast}
        onCancel={() => setConfirmDeletePast(false)}
      />
    </div>
  );
}
