"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";

export function ShareThisWeekButton({ urlPath = "/this-week" }: { urlPath?: string }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${urlPath}` : urlPath;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "EDM This Week in Nairobi | AFREQA",
          text: "Check out EDM events happening in Nairobi this week.",
          url: fullUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(fullUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // Ignore clipboard denial
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-mono text-zinc-200 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>Link copied</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5 text-pink-400" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
