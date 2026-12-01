"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Edit2,
  Trash2,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import { AdminConfirmModal } from "@/components/admin/AdminConfirmModal";

export interface FaqRow {
  id: string;
  question: string;
  answer: string;
  category: "TICKETING" | "VENUE" | "POLICIES" | "TRANSPORT" | "GENERAL";
  sortOrder: number;
  isPublished: boolean;
}

const CATEGORIES = ["TICKETING", "POLICIES", "VENUE", "TRANSPORT", "GENERAL"] as const;

export function FaqManager({ initialItems }: { initialItems: FaqRow[] }) {
  const router = useRouter();
  const [items, setItems] = useState<FaqRow[]>(initialItems);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<FaqRow | null>(null);

  const [form, setForm] = useState({
    question: "",
    answer: "",
    category: "GENERAL" as FaqRow["category"],
    isPublished: true,
  });

  const grouped = useMemo(() => {
    return CATEGORIES.map((cat) => ({
      category: cat,
      rows: items.filter((i) => i.category === cat),
    })).filter((g) => g.rows.length > 0);
  }, [items]);

  const openNew = () => {
    setEditingId(null);
    setForm({ question: "", answer: "", category: "GENERAL", isPublished: true });
    setError(null);
    setFieldErrors({});
    setShowForm(true);
  };

  const openEdit = (item: FaqRow) => {
    setEditingId(item.id);
    setForm({
      question: item.question,
      answer: item.answer,
      category: item.category,
      isPublished: item.isPublished,
    });
    setError(null);
    setFieldErrors({});
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const errs: Record<string, string> = {};
    if (!form.question.trim()) errs.question = "Question is required.";
    if (!form.answer.trim()) errs.answer = "Answer is required.";
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      const firstKey = Object.keys(errs)[0];
      document.getElementById(`faq-${firstKey}`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/api/admin/faq/${editingId}` : "/api/admin/faq";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to save FAQ item");
        return;
      }

      if (editingId) {
        setItems((prev) => prev.map((r) => (r.id === editingId ? data : r)));
      } else {
        setItems((prev) => [...prev, data]);
      }
      setShowForm(false);
      router.refresh();
    } catch {
      setError("Network error saving FAQ");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: FaqRow) => {
    const res = await fetch(`/api/admin/faq/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !item.isPublished }),
    });
    if (res.ok) {
      const updated = await res.json();
      setItems((prev) => prev.map((r) => (r.id === item.id ? updated : r)));
      router.refresh();
    }
  };

  const handleMove = async (item: FaqRow, direction: -1 | 1) => {
    const idx = items.findIndex((i) => i.id === item.id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= items.length) return;

    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved!);
    setItems(next);

    await fetch("/api/admin/faq", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: next.map((i) => i.id) }),
    });
    router.refresh();
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/faq/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>Add FAQ Item</span>
        </button>
      </div>

      {showForm && (
        <form
          noValidate
          onSubmit={handleSave}
          className="rounded-2xl bg-afreqa-stage/80 border border-white/10 p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h2 className="font-display font-bold text-base text-white">
              {editingId ? "Edit FAQ Item" : "New FAQ Item"}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="faq-category" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Category
              </label>
              <select
                id="faq-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as FaqRow["category"] })}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2.5 pt-5 text-xs font-mono text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="rounded border-white/20 bg-black text-afreqa-teal"
              />
              <span>Published on /faq</span>
            </label>
            <div className="md:col-span-2">
              <label htmlFor="faq-question" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Question *
              </label>
              <input
                id="faq-question"
                type="text"
                maxLength={300}
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
                aria-invalid={Boolean(fieldErrors.question)}
                aria-describedby={fieldErrors.question ? "faq-question-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
              {fieldErrors.question && (
                <p id="faq-question-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.question}
                </p>
              )}
            </div>
            <div className="md:col-span-2">
              <label htmlFor="faq-answer" className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                Answer *
              </label>
              <textarea
                id="faq-answer"
                rows={4}
                maxLength={2000}
                value={form.answer}
                onChange={(e) => setForm({ ...form, answer: e.target.value })}
                aria-invalid={Boolean(fieldErrors.answer)}
                aria-describedby={fieldErrors.answer ? "faq-answer-err" : undefined}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white"
              />
              {fieldErrors.answer && (
                <p id="faq-answer-err" role="alert" className="text-[11px] text-red-400 mt-1">
                  {fieldErrors.answer}
                </p>
              )}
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
              {saving ? "Saving..." : editingId ? "Save FAQ" : "Create FAQ"}
            </button>
          </div>
        </form>
      )}

      {grouped.length === 0 ? (
        <div className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 py-12 text-center text-xs font-mono text-zinc-400">
          No FAQ items yet.
        </div>
      ) : (
        grouped.map((group) => (
          <div
            key={group.category}
            className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 overflow-hidden"
          >
            <div className="px-5 py-3 bg-white/5 border-b border-white/10 text-xs font-mono font-bold uppercase tracking-wider text-afreqa-teal">
              {group.category} ({group.rows.length})
            </div>
            <div className="divide-y divide-white/5">
              {group.rows.map((item) => {
                const globalIdx = items.findIndex((i) => i.id === item.id);
                return (
                  <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-white">{item.question}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            item.isPublished
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-zinc-700/60 text-zinc-300"
                          }`}
                        >
                          {item.isPublished ? "PUBLISHED" : "HIDDEN"}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 line-clamp-2">{item.answer}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={globalIdx === 0}
                        onClick={() => handleMove(item, -1)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 disabled:opacity-30"
                        title="Move up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={globalIdx === items.length - 1}
                        onClick={() => handleMove(item, 1)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 disabled:opacity-30"
                        title="Move down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(item)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                        title={item.isPublished ? "Hide" : "Publish"}
                      >
                        {item.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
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
              })}
            </div>
          </div>
        ))
      )}

      <AdminConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete FAQ Item"
        description={`Delete "${deleteTarget?.question || ""}"?`}
        confirmText="Delete FAQ"
        variant="danger"
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
