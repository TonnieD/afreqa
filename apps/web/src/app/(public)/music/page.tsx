import React from "react";
import Link from "next/link";
import {
  Headphones,
  Radio,
  Disc,
  ArrowUpRight,
  ExternalLink,
} from "lucide-react";
import { SpotifySection } from "@/components/festival/SpotifySection";
import { TrackOfTheWeek, type PublicTrackPick } from "@/components/festival/TrackOfTheWeek";
import type { Playlist } from "@/lib/spotify";
import {
  buildTrackEmbedUrl,
  db,
  resolveMediaUrl,
  selectCurrentTrackPick,
  selectPastTrackPicks,
} from "@afreqa/core";

export const revalidate = 300;

export const metadata = {
  title: "Official Playlists & Music | Afreqa Nairobi",
  description:
    "Stream official Afreqa festival playlists and our weekly track spotlight on Spotify, SoundCloud, and YouTube.",
};

export default async function MusicPage() {
  const now = new Date();
  let playlists: Playlist[] = [];
  let currentTrack: PublicTrackPick | null = null;
  let pastPicks: PublicTrackPick[] = [];
  let pastPicksVisible = true;

  try {
    const [playlistSetting, pastSetting, dbTracks] = await Promise.all([
      db.siteSetting.findUnique({ where: { key: "spotify.playlists" } }),
      db.siteSetting.findUnique({ where: { key: "music.pastPicksVisible" } }),
      db.trackOfTheWeek.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { startsAt: "desc" },
      }),
    ]);

    if (playlistSetting?.jsonValue && Array.isArray(playlistSetting.jsonValue)) {
      playlists = playlistSetting.jsonValue as unknown as Playlist[];
    }
    if (pastSetting?.value === "false") {
      pastPicksVisible = false;
    }

    const toPublic = (t: (typeof dbTracks)[number]): PublicTrackPick => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      provider: t.provider,
      sourceUrl: t.sourceUrl,
      embedUrl: buildTrackEmbedUrl(t.provider, t.embedId),
      note: t.note,
      coverSrc: t.coverUrl ? resolveMediaUrl(t.coverUrl) : null,
    });

    const cur = selectCurrentTrackPick(dbTracks, now);
    if (cur) {
      currentTrack = toPublic(cur);
    }
    pastPicks = selectPastTrackPicks(dbTracks, now, 8).map(toPublic);
  } catch {
    // Fallback to empty if DB unavailable
  }

  return (
    <div className="space-y-16 pb-24 pt-8">
      {/* 1. Header Banner */}
      <section className="text-center px-4 max-w-4xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-pink-400 text-xs font-mono font-bold tracking-widest uppercase">
          <Headphones className="w-3.5 h-3.5" />
          <span>Afreqa Sound Archive</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl text-white uppercase tracking-tight">
          SOUNDS OF <span className="text-festival-gradient">AFREQA</span>
        </h1>
        <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed font-normal">
          Curated electronic dance music soundscapes, weekly track spotlights, and festival warmup playlists.
        </p>
      </section>

      {/* 2. Track of the Week Feature (hidden if no published past/current pick) */}
      {currentTrack && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <TrackOfTheWeek
            currentTrack={currentTrack}
            pastPicks={pastPicks}
            pastPicksVisible={pastPicksVisible}
          />
        </section>
      )}

      {/* 3. Main Spotify Interactive Section (hidden when no playlists configured) */}
      {playlists.length > 0 && (
        <>
          <div className="w-full">
            <SpotifySection initialPlaylists={playlists} />
          </div>

          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-pink-400" />
                <h2 className="font-display font-bold text-xl text-white uppercase tracking-wide">
                  Official Sound Pillars &amp; Curations ({playlists.length})
                </h2>
              </div>
              <a
                href="https://open.spotify.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-zinc-400 hover:text-pink-400 flex items-center gap-1 transition"
              >
                <span>Open Spotify Web &amp; Mobile App</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {playlists.map((pl, idx) => (
                <div
                  key={pl.id}
                  className="rounded-3xl bg-[#0f1117]/80 backdrop-blur-md border border-white/10 p-6 flex flex-col justify-between gap-5 hover:border-emerald-500/30 transition-all shadow-xl"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-pink-400 px-2.5 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 font-bold">
                          {pl.fanbaseRank.split("•")[0].trim()}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 font-semibold">
                          {pl.genre}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-zinc-500">
                        Pillar 0{idx + 1}
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-xl text-white">
                      {pl.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {pl.tagline}
                    </p>

                    {pl.soundReferences && (
                      <p className="text-[11px] font-mono text-zinc-400">
                        <strong className="text-zinc-300">References:</strong>{" "}
                        {pl.soundReferences}
                      </p>
                    )}
                  </div>

                  {pl.status === "live" ? (
                    <div className="rounded-2xl overflow-hidden border border-white/10 bg-black/60 shadow-inner">
                      <iframe
                        title={pl.title}
                        src={`https://open.spotify.com/embed/${pl.spotifyUri}?utm_source=generator&theme=0`}
                        width="100%"
                        height="152"
                        frameBorder="0"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        className="w-full"
                      />
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-pink-500/20 bg-black/50 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-pink-400 font-bold">
                          Resident Curation Drop
                        </span>
                        <span className="text-zinc-500">{pl.bpm}</span>
                      </div>
                      <p className="text-xs text-zinc-400">
                        Official Spotify drop releasing with edition timetable. Producers &amp; DJs can submit tracks for resident B2B inclusion.
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-xs font-mono text-zinc-500">
                      {pl.curator}
                    </span>

                    {pl.status === "live" ? (
                      <a
                        href={pl.spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-mono text-xs font-bold transition active:scale-95"
                      >
                        <span>Open on Spotify</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <Link
                        href="/contact?subject=ARTIST_SUBMISSION"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/30 text-pink-300 font-mono text-xs font-bold transition active:scale-95"
                      >
                        <span>Submit Track</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* 5. Community Playlist Submission Callout */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl p-8 sm:p-10 relative overflow-hidden bg-gradient-to-r from-[#0d1512] via-[#0f1117] to-[#12111d] border border-emerald-500/20 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xl">
          <div className="space-y-2 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
              <Disc className="w-3.5 h-3.5" />
              <span>Are You An Electronic Producer or DJ?</span>
            </div>
            <h3 className="font-display font-bold text-2xl text-white">
              Submit Your Tracks to Afreqa Playlists
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
              We spotlight upcoming Kenyan and international electronic talent. Submit your original Progressive EDM anthems, Big Room, Melodic Techno, Techno, or Hardstyle productions for consideration in our curator drops.
            </p>
          </div>

          <Link
            href="/contact?subject=ARTIST_SUBMISSION"
            className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
          >
            <span>Submit Track / Demo</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
