"use client";

import React, { useState } from "react";
import { Sparkles, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { SubscribeModal } from "@/components/forms/SubscribeModal";

export function SubscribeSection({
  emailAllowlistActive = false,
}: {
  emailAllowlistActive?: boolean;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      setError("Please provide a valid email address.");
      document.getElementById("subscribe-quick-email")?.focus();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          source: "homepage_section",
          interests: ["festivals", "early-bird"],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to subscribe.");
      }

      setDeliveryStatus(data.deliveryStatus || "sent");
      setSuccessMessage(
        data.message ||
          `We've sent a verification link to ${email}. Click it to confirm your frequency.`,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="rounded-3xl p-8 sm:p-12 relative overflow-hidden bg-gradient-to-br from-black/80 via-afreqa-midnight to-afreqa-stage border border-white/10 shadow-2xl">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-purple-900/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-400 text-xs font-mono font-bold tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Inner Circle Access</span>
            </div>

            <h3 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
              Unlock Nairobi&apos;s Electronic Movement
            </h3>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Join electronic dancers across Nairobi who receive private presale allocations, secret stage takeover notices, and exclusive festival updates.
            </p>

            {successMessage ? (
              <div
                aria-live="polite"
                className={`p-6 rounded-2xl bg-black/60 border text-center animate-fadeIn ${
                  deliveryStatus === "blocked_allowlist" || deliveryStatus === "unconfigured"
                    ? "border-amber-500/40"
                    : "border-pink-500/30"
                }`}
              >
                <CheckCircle2
                  className={`w-10 h-10 mx-auto mb-2 ${
                    deliveryStatus === "blocked_allowlist" || deliveryStatus === "unconfigured"
                      ? "text-amber-400"
                      : "text-pink-400"
                  }`}
                />
                <h4 className="font-bold text-lg text-white">
                  {deliveryStatus === "blocked_allowlist" || deliveryStatus === "unconfigured"
                    ? "Subscription Saved (Unverified)"
                    : deliveryStatus === "queued"
                    ? "Confirmation Queued"
                    : "Confirmation Email Sent"}
                </h4>
                <p className="text-xs text-zinc-300 mt-1">{successMessage}</p>
              </div>
            ) : (
              <form noValidate onSubmit={handleQuickSubmit} className="space-y-3">
                <div aria-live="polite">
                  {error && (
                    <p id="subscribe-quick-error" role="alert" className="text-xs text-red-400 font-mono">
                      {error}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
                  <input
                    id="subscribe-quick-email"
                    type="email"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "subscribe-quick-error" : undefined}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 px-5 py-3.5 rounded-full bg-black/70 border border-white/15 text-white placeholder-zinc-500 text-sm focus:outline-none focus:border-pink-500 transition"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-shrink-0 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-extrabold text-xs uppercase tracking-wider transition shadow-lg shadow-pink-950/30 active:scale-95 disabled:opacity-50"
                  >
                    <span>{loading ? "Connecting..." : "Join Frequency"}</span>
                    <ArrowRight className="w-4 h-4 text-white" />
                  </button>
                </div>

                <div className="flex items-center justify-center gap-3 pt-2 text-[11px] text-zinc-400 font-mono">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-pink-400" />
                    <span>KDPA 2019 Compliant</span>
                  </span>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="text-pink-400 hover:underline"
                  >
                    Custom Preferences (WhatsApp & Genres)
                  </button>
                </div>
                {emailAllowlistActive && (
                  <p className="text-[11px] font-mono text-amber-300/90 pt-1">
                    Demo notice: Verification emails only go to allow-listed addresses.
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </section>

      <SubscribeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultSource="homepage_modal"
      />
    </>
  );
}

