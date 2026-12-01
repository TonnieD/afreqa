"use client";

import { useState } from "react";
import { Send, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import { AdminConfirmModal } from "@/components/admin/AdminConfirmModal";

interface CampaignItem {
  id: string;
  title: string;
  subject: string;
  status: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  skippedCount?: number;
  sentAt?: Date | null;
  createdAt: Date;
}

interface BudgetInfo {
  used24h: number;
  dailyLimit: number;
  transactionalReserve: number;
  campaignRemaining: number;
  warning80: boolean;
}

export function CampaignComposer({
  adminEmail,
  initialBudget,
  initialCampaigns,
}: {
  adminEmail: string;
  initialBudget: BudgetInfo;
  initialCampaigns: CampaignItem[];
}) {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(initialCampaigns);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [contentHtml, setContentHtml] = useState(
    `<h1 style="color: #EDECEC;">Secret Frequency Alert</h1>\n<p style="color: #B6B5B5;">Early Bird tickets for Afreqa: Resonance have dropped. Click below to claim yours:</p>\n<p><a href="https://afreqa.com/go/tickets/resonance" style="display: inline-block; padding: 12px 28px; background: #16F4D0; color: #0B0504; font-weight: bold; border-radius: 50px; text-decoration: none;">Get Early Bird Tickets</a></p>`
  );
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; subject?: string }>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const toggleInterest = (tag: string) => {
    setSelectedInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { title?: string; subject?: string } = {};
    if (!title.trim()) errs.title = "Internal campaign title is required.";
    if (!subject.trim()) errs.subject = "Email subject line is required.";
    setFieldErrors(errs);
    if (errs.title) {
      document.getElementById("campaign-title")?.focus();
      return;
    }
    if (errs.subject) {
      document.getElementById("campaign-subject")?.focus();
      return;
    }
    setConfirmOpen(true);
  };

  const handleSendTest = async () => {
    setTesting(true);
    setStatusMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/campaigns/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, contentHtml }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to send test campaign email.");
      } else if (data.status === "sent") {
        setStatusMessage(`Test email sent to ${adminEmail}.`);
      } else if (data.status === "skipped_allowlist") {
        setError(`Not sent: ${adminEmail} is blocked by EMAIL_ALLOWLIST.`);
      } else if (data.status === "unconfigured") {
        setError("Not sent: mail transport (SMTP) is not configured.");
      } else if (data.status === "budget_exceeded") {
        setError("Not sent: rolling 24h email budget reached.");
      } else {
        setError(`Test delivery failed (${data.error || data.status}).`);
      }
    } catch {
      setError("Network error sending test email.");
    } finally {
      setTesting(false);
    }
  };

  const executeDispatch = async () => {
    setSending(true);
    setStatusMessage(null);
    setError(null);
    setConfirmOpen(false);

    try {
      const res = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subject,
          previewText,
          contentHtml,
          segmentInterests: selectedInterests,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to dispatch campaign");

      setCampaigns([data, ...campaigns]);
      const enqueueErrCount = Array.isArray(data.enqueueErrors) ? data.enqueueErrors.length : 0;
      setStatusMessage(
        `Campaign "${data.title}" queued for ${data.totalRecipients} verified subscribers` +
          (enqueueErrCount > 0 ? ` (${enqueueErrCount} enqueue error(s) recorded).` : "!"),
      );
      setTitle("");
      setSubject("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Campaign Form */}
      <div className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 p-6 space-y-4">
        <h2 className="font-bold text-base text-afreqa-chrome-high border-b border-afreqa-chrome-high/10 pb-3">
          Compose Newsletter Transmission
        </h2>

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label htmlFor="campaign-title" className="block font-mono uppercase text-afreqa-silver mb-1">
              Internal Campaign Title *
            </label>
            <input
              id="campaign-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? "campaign-title-err" : undefined}
              placeholder="e.g. Resonance Early Bird Drop"
              className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/15 text-afreqa-chrome-high text-sm focus:outline-none focus:border-afreqa-teal transition"
            />
            {fieldErrors.title && (
              <p id="campaign-title-err" role="alert" className="text-[11px] text-red-400 mt-1">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="campaign-subject" className="block font-mono uppercase text-afreqa-silver mb-1">
              Email Subject Line *
            </label>
            <input
              id="campaign-subject"
              type="text"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (fieldErrors.subject) setFieldErrors((p) => ({ ...p, subject: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.subject)}
              aria-describedby={fieldErrors.subject ? "campaign-subject-err" : undefined}
              placeholder="⚡ Afreqa: Resonance tickets are live"
              className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/15 text-afreqa-chrome-high text-sm focus:outline-none focus:border-afreqa-teal transition"
            />
            {fieldErrors.subject && (
              <p id="campaign-subject-err" role="alert" className="text-[11px] text-red-400 mt-1">
                {fieldErrors.subject}
              </p>
            )}
          </div>

          <div>
            <label className="block font-mono uppercase text-afreqa-silver mb-1">
              Preview Text (Inbox snippet)
            </label>
            <input
              type="text"
              value={previewText}
              onChange={(e) => setPreviewText(e.target.value)}
              placeholder="Grab Early Bird before prices increase..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/15 text-afreqa-chrome-high text-sm focus:outline-none focus:border-afreqa-teal transition"
            />
          </div>

          <div>
            <label className="block font-mono uppercase text-afreqa-silver mb-1">
              HTML Email Body *
            </label>
            <textarea
              rows={8}
              required
              value={contentHtml}
              onChange={(e) => setContentHtml(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-afreqa-shadow border border-afreqa-chrome-high/15 text-afreqa-chrome-high text-xs font-mono focus:outline-none focus:border-afreqa-teal transition"
            />
          </div>

          <div>
            <label className="block font-mono uppercase text-afreqa-silver mb-1.5">
              Audience Filter (All active if unselected)
            </label>
            <div className="flex flex-wrap gap-2">
              {["festivals", "early-bird", "secret-lineups", "merch"].map((tag) => {
                const isSelected = selectedInterests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`px-3 py-1 rounded-full text-xs font-mono transition border ${
                      isSelected
                        ? "bg-afreqa-teal/15 border-afreqa-teal text-afreqa-teal font-bold"
                        : "bg-white/5 border-white/10 text-afreqa-silver"
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={handleSendTest}
              disabled={testing || sending}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs uppercase tracking-wider transition disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              <span>{testing ? "Sending Test..." : "Send Test to Myself"}</span>
            </button>
            <button
              type="submit"
              disabled={sending}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-full bg-afreqa-teal text-afreqa-shadow font-extrabold text-xs uppercase tracking-wider shadow-glow-teal hover:opacity-90 transition disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? "Enqueuing..." : "Dispatch Broadcast"}</span>
            </button>
          </div>
        </form>
        <div className="text-[11px] font-mono text-afreqa-silver-mid pt-2 border-t border-white/5">
          24h Campaign Budget: <strong>{initialBudget.campaignRemaining}</strong> remaining (
          {initialBudget.used24h}/{initialBudget.dailyLimit} used) • Scheduler: every 15 min
        </div>
      </div>

      {/* Broadcast History & Live Preview */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 p-6">
          <h2 className="font-bold text-base text-afreqa-chrome-high border-b border-afreqa-chrome-high/10 pb-3 mb-4">
            Live HTML Body Preview
          </h2>
          <div
            className="p-5 rounded-xl bg-afreqa-shadow border border-white/10 text-xs text-afreqa-silver overflow-hidden max-h-72 overflow-y-auto"
            dangerouslySetInnerHTML={{ __html: contentHtml }}
          />
        </div>

        <div className="rounded-2xl bg-afreqa-stage/70 border border-afreqa-chrome-high/10 p-6">
          <h2 className="font-bold text-base text-afreqa-chrome-high border-b border-afreqa-chrome-high/10 pb-3 mb-4">
            Transmission History
          </h2>

          <div className="space-y-3">
            {campaigns.length === 0 ? (
              <p className="text-xs text-afreqa-silver-mid text-center py-4">No past campaigns.</p>
            ) : (
              campaigns.map((camp) => {
                const skipped = camp.skippedCount ?? 0;
                const waiting = Math.max(
                  0,
                  camp.totalRecipients - camp.sentCount - camp.failedCount - skipped,
                );
                return (
                  <div
                    key={camp.id}
                    className="p-3.5 rounded-xl bg-afreqa-shadow border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-afreqa-chrome-high">{camp.title}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-zinc-300">
                          {camp.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-afreqa-silver-mid font-mono">{camp.subject}</div>
                    </div>
                    <div className="text-right font-mono text-[11px] space-x-2">
                      <span className="text-afreqa-teal font-bold">{camp.sentCount} sent</span>
                      <span className="text-zinc-400">{waiting} waiting</span>
                      {skipped > 0 && <span className="text-amber-300">{skipped} skipped</span>}
                      {camp.failedCount > 0 && (
                        <span className="text-red-400">{camp.failedCount} failed</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* System Confirmation Dialog (Replaces native browser confirm) */}
      <AdminConfirmModal
        isOpen={confirmOpen}
        title="Broadcast Dispatch Confirmation"
        description={`Are you sure you want to dispatch campaign "${title || subject || "Untitled"}"? This will immediately queue automated email dispatches to all selected subscribers and record an audit log in the database.`}
        confirmText="Dispatch Broadcast"
        variant="primary"
        isLoading={sending}
        onConfirm={executeDispatch}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

