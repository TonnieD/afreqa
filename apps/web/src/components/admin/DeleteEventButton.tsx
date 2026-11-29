"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, AlertTriangle, X } from "lucide-react";

interface DeleteEventButtonProps {
  eventId: string;
  eventTitle: string;
  counts: {
    ticketPhases: number;
    lineup: number;
    albums: number;
    mediaAssets: number;
    clickEvents: number;
  };
}

export function DeleteEventButton({ eventId, eventTitle, counts }: DeleteEventButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canConfirm = confirmText === eventTitle;

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    setDeleting(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/events/${eventId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmTitle: confirmText }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to delete event");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Network error while deleting event");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setConfirmText("");
          setError(null);
          setOpen(true);
        }}
        className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition"
        title="Delete event"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 text-left">
          <form
            onSubmit={handleDelete}
            className="w-full max-w-md rounded-2xl bg-afreqa-stage border border-red-500/30 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-red-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="font-display font-bold text-base text-white">
                  Delete Event Permanently
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-zinc-300 space-y-2">
              <p>
                You are about to delete <strong className="text-white">{eventTitle}</strong>.
              </p>
              <ul className="list-disc pl-5 space-y-1 font-mono text-[11px] text-zinc-400">
                <li>Deletes {counts.ticketPhases} ticket phase(s) and {counts.lineup} lineup slot(s).</li>
                <li>Keeps {counts.albums} album(s) &amp; {counts.mediaAssets} media asset(s) (unlinked).</li>
                <li>Keeps {counts.clickEvents} click analytics record(s) (unlinked).</li>
              </ul>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-zinc-400 mb-1.5">
                Type <strong className="text-white select-all">{eventTitle}</strong> to confirm:
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/5 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canConfirm || deleting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white disabled:opacity-40"
              >
                {deleting ? "Deleting..." : "Delete Event"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
