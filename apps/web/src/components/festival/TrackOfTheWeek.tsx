"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Flame, ArrowUpRight, Share2, Play, Disc3, Check } from "lucide-react";

export interface PublicTrackPick {
  id: string;
  title: string;
  artist: string;
  provider: "SPOTIFY" | "SOUNDCLOUD" | "YOUTUBE";
  sourceUrl: string;
  embedUrl: string;
  note: string | null;
  coverSrc: string | null;
}

interface TrackOfTheWeekProps {
  currentTrack: PublicTrackPick | null;
  pastPicks?: PublicTrackPick[];
  pastPicksVisible?: boolean;
}

export function TrackOfTheWeek({
  currentTrack,
  pastPicks = [],
  pastPicksVisible = true,
}: TrackOfTheWeekProps) {
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!currentTrack) {
    return null;
  }

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(currentTrack.sourceUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Ignore clipboard denial
      }
    }
  };

  const providerLabel =
    currentTrack.provider === "SPOTIFY"
      ? "Spotify"
      : currentTrack.provider === "SOUNDCLOUD"
      ? "SoundCloud"
      : "YouTube";

  return (
    <div className="space-y-8">
      <div className="rounded-3xl glass-panel p-6 sm:p-10 lg:p-12 relative overflow-hidden border border-pink-500/30 shadow-2xl bg-gradient-to-br from-[#0c0d13] via-[#121622] to-[#0c0d13]">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-300 text-xs font-mono font-bold tracking-widest uppercase">
            <Flame className="w-3.5 h-3.5 text-pink-400" />
            <span>AFREQA TRACK OF THE WEEK</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-zinc-400 px-3 py-1 rounded-full bg-white/5 border border-white/10 uppercase">
              {providerLabel}
            </span>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-zinc-300 transition"
              title="Copy track link"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied!" : "Share"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <h3 className="font-display font-black text-3xl sm:text-5xl text-white tracking-tight">
                {currentTrack.title}
              </h3>
              <p className="text-base sm:text-lg text-zinc-300 font-medium">
                By <span className="text-white font-bold">{currentTrack.artist}</span>
              </p>
            </div>

            {currentTrack.note && (
              <div className="rounded-2xl bg-black/40 border border-white/10 p-5">
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {currentTrack.note}
                </p>
              </div>
            )}

            <div className="flex items-center gap-4 pt-1">
              <a
                href={currentTrack.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white font-extrabold text-xs uppercase tracking-wider transition-all"
              >
                <span>Open on {providerLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            {loaded ? (
              <div className="rounded-2xl overflow-hidden border border-white/15 bg-black shadow-2xl">
                <iframe
                  title={`${currentTrack.title} by ${currentTrack.artist} (${providerLabel} player)`}
                  src={currentTrack.embedUrl}
                  width="100%"
                  height={currentTrack.provider === "YOUTUBE" ? 315 : 352}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
                  allow="encrypted-media; picture-in-picture"
                  className="w-full border-0"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoaded(true)}
                className="group relative w-full h-[315px] sm:h-[352px] rounded-2xl overflow-hidden border border-white/15 bg-[#07040d] flex flex-col items-center justify-center gap-4 text-center p-6 hover:border-pink-500/50 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
                aria-label={`Load ${providerLabel} player for ${currentTrack.title} by ${currentTrack.artist}`}
              >
                {currentTrack.coverSrc ? (
                  <Image
                    src={currentTrack.coverSrc}
                    alt={`${currentTrack.title} cover`}
                    fill
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover opacity-40 group-hover:opacity-50 transition"
                  />
                ) : (
                  <Disc3 className="w-12 h-12 text-pink-400/50" />
                )}
                <div className="relative z-10 flex flex-col items-center gap-3">
                  <span className="w-16 h-16 rounded-full bg-pink-600 group-hover:bg-pink-500 text-white flex items-center justify-center shadow-xl transition-transform group-hover:scale-105">
                    <Play className="w-7 h-7 ml-0.5 fill-current" />
                  </span>
                  <span className="text-xs font-mono font-bold uppercase tracking-widest text-white">
                    Click to load {providerLabel} player
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>

      {pastPicksVisible && pastPicks.length > 0 && (
        <div className="rounded-2xl bg-[#0f1117]/80 border border-white/10 p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-white uppercase tracking-wide">
            Past Picks ({pastPicks.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {pastPicks.map((pick) => (
              <a
                key={pick.id}
                href={pick.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-xl bg-black/40 border border-white/10 hover:border-pink-500/40 transition flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{pick.title}</div>
                  <div className="text-[11px] text-zinc-400 truncate">{pick.artist}</div>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-pink-400 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
