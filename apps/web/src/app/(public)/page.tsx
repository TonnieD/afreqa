import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Ticket,
  ArrowUpRight,
  Calendar,
  MapPin,
  Sparkles,
  Music,
  ShieldCheck,
  Zap,
  Radio,
  ArrowRight,
  MessageCircle,
} from "lucide-react";
import {
  db,
  formatNairobiDate,
  getEventTimingState,
  getTicketCta,
  resolveMediaUrl,
  selectHeroEvent,
} from "@afreqa/core";
import { CountdownTimer } from "@/components/festival/CountdownTimer";
import { TicketPhaseStrip } from "@/components/festival/TicketPhaseStrip";
import { SubscribeSection } from "@/components/festival/SubscribeSection";
import { SpotifySection } from "@/components/festival/SpotifySection";
import { CommunityWeekSection } from "@/components/festival/CommunityWeekSection";
import { parseEventMetadata } from "@/lib/event-metadata";
import { getPublicThisWeekCommunityListings } from "@/lib/public-events";

export const revalidate = 300;

export default async function HomePage() {
  const now = new Date();
  let publishedEvents: Awaited<ReturnType<typeof loadPublishedEvents>> = [];

  async function loadPublishedEvents() {
    return db.event.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { date: "asc" },
      include: {
        ticketPhases: { orderBy: { sortOrder: "asc" } },
        lineup: { include: { artist: true }, orderBy: { sortOrder: "asc" } },
      },
    });
  }

  try {
    publishedEvents = await loadPublishedEvents();
  } catch {
    publishedEvents = [];
  }

  const heroEvent = selectHeroEvent(publishedEvents, now);
  const weekListings = await getPublicThisWeekCommunityListings(publishedEvents, now, 8);

  const cta = getTicketCta(heroEvent, now);
  const timing = heroEvent ? getEventTimingState(heroEvent, now) : null;
  const meta = heroEvent ? parseEventMetadata(heroEvent.description, heroEvent.date) : null;

  const heroImageSrc = resolveMediaUrl(
    heroEvent?.heroImageUrl || "/images/afreqa-live-crowd.jpg",
  );
  const posterImageSrc = heroEvent?.posterUrl
    ? resolveMediaUrl(heroEvent.posterUrl)
    : null;

  const phases = heroEvent
    ? heroEvent.ticketPhases
        .filter((tp) => meta?.hasTableBooking || !/table/i.test(tp.name))
        .map((tp) => ({
          id: tp.id,
          name: tp.name,
          price: tp.priceKes,
          currency: "KES",
          status: tp.status as "ON_SALE" | "SOLD_OUT" | "UPCOMING",
          description: tp.description || meta?.phaseDescriptions[tp.name] || null,
        }))
    : [];

  const lineup = heroEvent
    ? heroEvent.lineup.map((slot) => ({
        id: slot.id,
        name: slot.artist.name,
        genre: slot.artist.genres.join(" • ") || "Electronic",
        time:
          slot.setStartTime && slot.setEndTime
            ? `${slot.setStartTime} – ${slot.setEndTime}`
            : slot.setStartTime || "",
        stage: slot.stageName || "",
        bio: slot.artist.bio || "",
      }))
    : [];

  const showLineupDroppingSoon = Boolean(
    heroEvent && (heroEvent.lineupDroppingSoon || meta?.lineupDroppingSoon),
  );
  const showLineupSection = Boolean(
    heroEvent && (showLineupDroppingSoon || lineup.length > 0),
  );

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://afreqa.com";
  const eventJsonLd = heroEvent
    ? {
        "@context": "https://schema.org",
        "@type": "MusicEvent",
        name: heroEvent.title,
        description: meta?.cleanDescription || heroEvent.tagline || heroEvent.title,
        startDate: heroEvent.date.toISOString(),
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: {
          "@type": "Place",
          name: heroEvent.venueName,
          address: heroEvent.venueAddress || "Nairobi, Kenya",
        },
        image: posterImageSrc ? [`${appUrl}${posterImageSrc.startsWith("/") ? posterImageSrc : ""}`] : undefined,
        organizer: {
          "@type": "Organization",
          name: "AFREQA",
          url: appUrl,
        },
      }
    : null;

  return (
    <div className="flex flex-col gap-24 sm:gap-32 pb-24">
      {eventJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd) }}
        />
      )}

      {/* 1. CINEMATIC HERO SECTION */}
      <section className="relative min-h-[92vh] flex flex-col items-center justify-center text-center px-4 pt-16 pb-20 overflow-hidden">
        <div className="absolute inset-0 z-0 select-none pointer-events-none">
          <Image
            src={heroImageSrc}
            alt={heroEvent ? `${heroEvent.title} Hero` : "Afreqa Live Festival Crowd & Stage"}
            fill
            priority
            unoptimized
            sizes="100vw"
            className="object-cover object-center filter brightness-[0.75] contrast-[1.10]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070709]/75 via-[#070709]/35 to-[#070709]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,#070709_90%)] opacity-70" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-purple-900/15 rounded-full blur-[140px] pointer-events-none" />
        </div>

        <div className="relative z-10 flex flex-col items-center max-w-5xl mx-auto">
          {/* Dynamic Event Badge or Brand Fallback Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-pink-500/30 backdrop-blur-md text-pink-400 text-xs font-mono font-bold tracking-widest uppercase mb-8 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
            <span>
              {heroEvent
                ? heroEvent.tagline || heroEvent.title
                : "Nairobi Electronic Music Movement • Events Coming Soon"}
            </span>
          </div>

          {/* Afreqa Emblem */}
          <div className="relative mb-6 group cursor-default">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-full p-1 bg-white/10 border border-white/20 backdrop-blur-md shadow-2xl">
              <div className="relative w-full h-full rounded-full overflow-hidden border border-white/30">
                <Image
                  src="/brand/logo.jpg"
                  alt="Afreqa Festival Emblem"
                  fill
                  priority
                  sizes="112px"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>

          {/* Headline */}
          <h1 className="font-display font-black text-4xl sm:text-6xl md:text-7xl lg:text-8xl tracking-tight text-white max-w-5xl leading-[1.05] drop-shadow-md">
            FEEL THE <span className="text-festival-gradient">FREQUENCY</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg md:text-xl text-zinc-300 max-w-2xl mx-auto leading-relaxed font-light drop-shadow">
            Kenya&apos;s Hub for Electronic Dance Music. Anthemic Progressive EDM, Big Room, Melodic Techno, Techno, Hardstyle, Drum &amp; Bass, and Dubstep.
          </p>

          {heroEvent ? (
            <>
              {/* Next Edition Meta Bar */}
              <div className="mt-8 inline-flex flex-wrap items-center justify-center gap-3 px-5 py-2.5 rounded-2xl bg-black/60 border border-white/10 backdrop-blur-md font-mono text-xs text-zinc-300">
                <span className="text-pink-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  {heroEvent.title}
                </span>
                <span className="text-zinc-600 hidden sm:inline">•</span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                  {formatNairobiDate(heroEvent.date)}
                </span>
                <span className="text-zinc-600 hidden sm:inline">•</span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                  {heroEvent.venueName}
                </span>
              </div>

              {timing === "UPCOMING" && (
                <div className="mt-8 mb-8">
                  <CountdownTimer
                    targetDate={heroEvent.date.toISOString()}
                    eventTitle={heroEvent.title}
                  />
                </div>
              )}

              {/* Hero CTA cluster driven by getTicketCta */}
              <div className="flex flex-col sm:flex-row items-center gap-4 mt-4">
                {cta.show ? (
                  <a
                    href={`${cta.href}?placement=hero`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-extrabold text-sm sm:text-base tracking-wider uppercase shadow-xl hover:scale-105 transition-all duration-300 active:scale-95 shadow-pink-950/30"
                  >
                    <Ticket className="w-5 h-5 text-white" />
                    <span>{cta.label}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                ) : (
                  <Link
                    href={cta.href}
                    className="flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-extrabold text-sm sm:text-base tracking-wider uppercase shadow-xl hover:scale-105 transition-all duration-300 active:scale-95 shadow-pink-950/30"
                  >
                    <span>{cta.label}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}

                <Link
                  href="#spotlight"
                  className="flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm sm:text-base tracking-wide backdrop-blur-md transition-all active:scale-95"
                >
                  <span>Explore Lineup &amp; Venue</span>
                  <ArrowRight className="w-4 h-4 text-pink-400" />
                </Link>
              </div>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-4 mt-10">
              <Link
                href="#subscribe"
                className="flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-extrabold text-sm sm:text-base tracking-wider uppercase shadow-xl hover:scale-105 transition-all duration-300 active:scale-95 shadow-pink-950/30"
              >
                <span>Join the List</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/events#past"
                className="flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm sm:text-base tracking-wide backdrop-blur-md transition-all active:scale-95"
              >
                <span>Past Chronicles</span>
                <ArrowRight className="w-4 h-4 text-pink-400" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 2. NEXT GATHERING SPOTLIGHT (ONLY WHEN UPCOMING/LIVE EVENT EXISTS) */}
      {heroEvent && (
        <section id="spotlight" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full scroll-mt-28">
          <div className="rounded-3xl glass-panel p-6 sm:p-10 lg:p-12 relative overflow-hidden border border-white/10 shadow-2xl">
            <div className="absolute top-0 right-0 w-80 h-80 bg-purple-900/15 rounded-full blur-[120px] pointer-events-none" />

            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8 pb-10 border-b border-white/10">
              {posterImageSrc && (
                <div className="w-full max-w-[260px] mx-auto lg:mx-0 shrink-0 rounded-2xl bg-black/60 border border-white/10 p-2.5 shadow-xl">
                  <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-black">
                    <Image
                      src={posterImageSrc}
                      alt={`${heroEvent.title} Official Event Poster`}
                      fill
                      priority
                      unoptimized
                      sizes="(max-width: 1024px) 260px, 260px"
                      className="object-contain"
                    />
                  </div>
                </div>
              )}

              <div className="flex-1 space-y-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-pink-400 uppercase mb-2">
                    <Radio className="w-4 h-4 animate-pulse" />
                    <span>{timing === "LIVE" ? "Live Now" : "Next Official Edition"}</span>
                  </div>
                  <h2 className="font-display font-black text-3xl sm:text-5xl text-chrome">
                    {heroEvent.title}
                  </h2>
                  {meta?.cleanDescription && (
                    <p className="mt-2 text-zinc-400 max-w-xl text-sm sm:text-base leading-relaxed">
                      {meta.cleanDescription}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-zinc-300">
                  <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/60 border border-white/10">
                    <Calendar className="w-4 h-4 text-pink-400" />
                    <span>{formatNairobiDate(heroEvent.date)}</span>
                  </div>
                  <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/60 border border-white/10">
                    <MapPin className="w-4 h-4 text-zinc-400" />
                    <span>{heroEvent.venueName}</span>
                  </div>
                </div>
              </div>
            </div>

            {phases.length > 0 && (
              <div className="py-10">
                <h3 className="font-mono text-xs uppercase tracking-widest text-zinc-400 font-semibold mb-6 flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-pink-400" />
                  <span>Official Ticket Tiers (HustleSasa Live Inventory)</span>
                </h3>
                <TicketPhaseStrip phases={phases} eventSlug={heroEvent.slug} />
              </div>
            )}

            {showLineupSection && (
              <div className="pt-8 border-t border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                  <div>
                    <h3 className="font-display font-extrabold text-2xl text-white">
                      Official Festival Lineup
                    </h3>
                    <p className="text-xs font-mono text-pink-400 mt-0.5">
                      {heroEvent.venueName} • {formatNairobiDate(heroEvent.date)}
                      {heroEvent.doorsOpen ? ` • Doors: ${heroEvent.doorsOpen}` : ""}
                    </p>
                  </div>
                  <Link
                    href={`/events/${heroEvent.slug}`}
                    className="text-xs font-mono text-pink-400 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <span>Full Event Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
                  {posterImageSrc && (
                    <div className="lg:col-span-1 rounded-2xl bg-black/60 border border-white/10 p-3 shadow-xl space-y-3">
                      <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden border border-white/10">
                        <Image
                          src={posterImageSrc}
                          alt={`${heroEvent.title} Official Poster Artwork`}
                          fill
                          unoptimized
                          sizes="(max-width: 1024px) 100vw, 25vw"
                          className="object-cover"
                        />
                        <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-black/80 backdrop-blur-md text-pink-400 border border-pink-500/30">
                          OFFICIAL POSTER
                        </div>
                      </div>
                    </div>
                  )}

                  <div className={posterImageSrc ? "lg:col-span-3" : "lg:col-span-4"}>
                    {showLineupDroppingSoon ? (
                      <div className="rounded-2xl glass-panel p-8 sm:p-10 border border-pink-500/30 text-center relative overflow-hidden flex flex-col items-center justify-center min-h-[340px]">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-40 bg-purple-900/15 rounded-full blur-[90px] pointer-events-none" />
                        <div className="relative z-10 space-y-4 max-w-lg">
                          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-400 text-xs font-mono font-bold tracking-widest uppercase">
                            <Sparkles className="w-3.5 h-3.5 animate-spin" />
                            <span>Lineup Dropping Soon</span>
                          </div>
                          <div className="flex items-center justify-center gap-1.5 py-1">
                            {[40, 75, 55, 95, 60, 85, 45, 100, 70, 50, 90].map((h, i) => (
                              <span
                                key={i}
                                style={{ height: `${h * 0.3}px` }}
                                className="w-1.5 rounded-full bg-gradient-to-t from-pink-600 to-rose-400 animate-pulse"
                              />
                            ))}
                          </div>
                          <h4 className="font-display font-black text-2xl sm:text-3xl text-white tracking-tight">
                            ARTIST ROSTER UNDER CURATION
                          </h4>
                          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                            The festival sound architects are finalizing the electronic headliners and stage schedules for this edition.
                          </p>
                          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                            <a
                              href="https://whatsapp.com/channel/0029VbAYtdlCcW4lOTonkS0h"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition shadow-lg hover:shadow-emerald-500/20 active:scale-95"
                            >
                              <span>Join WhatsApp Channel For Drop</span>
                              <ArrowUpRight className="w-4 h-4" />
                            </a>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {lineup.map((dj) => (
                          <div
                            key={dj.id}
                            className="rounded-2xl glass-panel p-5 border border-white/10 hover:border-pink-500/40 transition-all duration-300 group hover:-translate-y-1"
                          >
                            {(dj.time || dj.stage) && (
                              <div className="flex items-center justify-between mb-2">
                                {dj.time && (
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-black/70 text-pink-400 border border-pink-500/30">
                                    {dj.time}
                                  </span>
                                )}
                                {dj.stage && (
                                  <span className="text-[10px] font-mono text-zinc-500">
                                    {dj.stage}
                                  </span>
                                )}
                              </div>
                            )}
                            <h4 className="font-display font-bold text-lg text-white group-hover:text-pink-400 transition-colors">
                              {dj.name}
                            </h4>
                            <p className="text-xs font-mono text-pink-400/90 mt-0.5">
                              {dj.genre}
                            </p>
                            {dj.bio && (
                              <p className="text-xs text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
                                {dj.bio}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. THE AFREQA EXPERIENCE (4 PILLARS) */}
      <section id="experience" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full scroll-mt-24">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="font-mono text-xs font-bold tracking-widest text-pink-400 uppercase">
            The Afreqa Experience
          </span>
          <h2 className="font-display font-black text-3xl sm:text-5xl text-chrome mt-2">
            Monumental Scale. Uncompromising Sound.
          </h2>
          <p className="mt-4 text-zinc-400 text-sm sm:text-base leading-relaxed">
            Every AFREQA edition is engineered as a high-octane sensory ritual, pairing monumental stage production with peak-velocity electronic dance music.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="rounded-2xl glass-panel p-6 border border-white/10 hover:border-pink-500/30 transition-all">
            <div className="w-12 h-12 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center mb-5 border border-pink-500/20">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-white mb-2">
              Monumental Stage Craft
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Custom-engineered light installations, synchronized stage visuals, laser matrices, and atmospheric haze designed to transport ravers into an immersive festival world.
            </p>
          </div>

          <div className="rounded-2xl glass-panel p-6 border border-white/10 hover:border-pink-500/30 transition-all">
            <div className="w-12 h-12 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center mb-5 border border-pink-500/20">
              <Music className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-white mb-2">
              Progressive EDM &amp; Festival Anthems
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              No watered-down pop. Euphoric Progressive EDM anthems, Big Room, Melodic Techno, Techno, Hardstyle, Drum &amp; Bass, and Dubstep uniting thousands of ravers.
            </p>
          </div>

          <div className="rounded-2xl glass-panel p-6 border border-white/10 hover:border-pink-500/30 transition-all">
            <div className="w-12 h-12 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center mb-5 border border-pink-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-white mb-2">
              Community &amp; Connection
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              A dedicated Nairobi rave community uniting electronic music fans, local selectors, and creatives on a welcoming dancefloor.
            </p>
          </div>

          <div className="rounded-2xl glass-panel p-6 border border-white/10 hover:border-pink-500/30 transition-all">
            <div className="w-12 h-12 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center mb-5 border border-pink-500/20">
              <Radio className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-white mb-2">
              Kenya&apos;s Electronic Music Hub
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              From flagship festival productions to curated soundscapes, visual archives, and community listings across Nairobi.
            </p>
          </div>
        </div>
      </section>

      {/* 4. CURATED SPOTIFY PLAYLISTS */}
      <SpotifySection />

      {/* 5. AUDIENCE CAPTURE & INNER CIRCLE */}
      <SubscribeSection emailAllowlistActive={Boolean(process.env.EMAIL_ALLOWLIST?.trim())} />

      {/* 6. WHATSAPP & COMMUNITY CALLOUT */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="rounded-3xl p-8 sm:p-12 relative overflow-hidden bg-gradient-to-r from-afreqa-midnight to-afreqa-stage border border-white/10 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-8 shadow-2xl">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold tracking-wider uppercase">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Direct WhatsApp Channel</span>
            </div>
            <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              Never Miss A Secret Drop
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Join the official Afreqa WhatsApp broadcast community for instant ticket drop links, secret after-parties, and exclusive artist announcements.
            </p>
          </div>

          <a
            href="https://whatsapp.com/channel/0029VbAYtdlCcW4lOTonkS0h"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 flex items-center gap-2.5 px-7 py-4 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm uppercase tracking-wider transition-all shadow-xl hover:scale-105 active:scale-95"
          >
            <MessageCircle className="w-4 h-4 text-black" />
            <span>Join WhatsApp Channel</span>
            <ArrowUpRight className="w-4 h-4 text-black" />
          </a>
        </div>
      </section>

      <CommunityWeekSection listings={weekListings} />

      {/* 7. QUICK FAQ TEASER */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center mb-10">
          <span className="font-mono text-xs font-bold tracking-widest text-pink-400 uppercase">
            Essentials
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-chrome mt-1">
            Gate &amp; Admission FAQ
          </h2>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl glass-panel p-5 border border-white/10">
            <h4 className="font-display font-bold text-base text-white">
              What is the minimum age to attend?
            </h4>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
              Afreqa is strictly 18+. Government-issued physical ID (National ID, Passport, or Valid Driver’s License) will be verified at gate entry. Digital photocopies are not accepted.
            </p>
          </div>

          <div className="rounded-2xl glass-panel p-5 border border-white/10">
            <h4 className="font-display font-bold text-base text-white">
              Where can I buy official tickets?
            </h4>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
              Official tickets are sold exclusively through our verified HustleSasa store. Tickets come with a cryptographic QR code scanned at the turnstiles. Never buy tickets from unauthorized third-party brokers.
            </p>
          </div>

          <div className="rounded-2xl glass-panel p-5 border border-white/10">
            <h4 className="font-display font-bold text-base text-white">
              Are pass-outs (re-entry) allowed?
            </h4>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
              For security reasons, pass-outs are strictly not permitted. Once your ticket QR code is scanned and you exit the festival perimeter, re-entry requires a new valid ticket.
            </p>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/faq"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-pink-400 hover:text-white transition-colors font-semibold"
          >
            <span>View All Prohibited Items, Parking &amp; Venue Guidelines</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
