import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  Calendar,
  MapPin,
  Clock,
  Ticket,
  ArrowUpRight,
  Download,
  Navigation,
  ShieldCheck,
  Sparkles,
  Camera,
} from "lucide-react";
import {
  db,
  formatNairobiDate,
  getEventTimingState,
  getTicketCta,
  resolveMediaUrl,
} from "@afreqa/core";
import { CountdownTimer } from "@/components/festival/CountdownTimer";
import { TicketPhaseStrip } from "@/components/festival/TicketPhaseStrip";
import { parseEventMetadata } from "@/lib/event-metadata";

export const revalidate = 300;

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: EventDetailPageProps) {
  const { slug } = await params;
  try {
    const event = await db.event.findFirst({
      where: { OR: [{ slug }, { id: slug }], status: "PUBLISHED" },
      select: { title: true, tagline: true, description: true },
    });
    if (event) {
      return {
        title: event.title,
        description: event.tagline || event.description?.slice(0, 160) || event.title,
      };
    }
  } catch {
    // DB unavailable
  }

  return {
    title: "Event Not Found | AFREQA",
  };
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params;

  const event = await db.event
    .findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
        status: "PUBLISHED",
      },
      include: {
        ticketPhases: { orderBy: { sortOrder: "asc" } },
        lineup: {
          orderBy: { sortOrder: "asc" },
          include: { artist: true },
        },
        albums: {
          where: { visibility: "PUBLISHED" },
          select: { slug: true, title: true },
          take: 1,
        },
      },
    })
    .catch(() => null);

  if (!event) {
    notFound();
  }

  const now = new Date();
  const timing = getEventTimingState(event, now);
  const cta = getTicketCta(event, now);
  const meta = parseEventMetadata(event.description, event.date);

  const phaseStripData = event.ticketPhases
    .filter((tp) => meta.hasTableBooking || !/table/i.test(tp.name))
    .map((tp) => ({
      id: tp.id,
      name: tp.name,
      price: tp.priceKes,
      currency: "KES",
      status: tp.status as "ON_SALE" | "SOLD_OUT" | "UPCOMING",
      description: tp.description || meta.phaseDescriptions[tp.name] || null,
    }));

  const mapSearchUrl =
    event.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${event.venueName}, ${event.venueAddress || "Nairobi, Kenya"}`,
    )}`;

  const isLineupDroppingSoon = event.lineupDroppingSoon || meta.lineupDroppingSoon;
  const hasLineup = event.lineup.length > 0;
  const cleanDescription = meta.cleanDescription;
  const externalPhotosUrl = event.photosUrl || meta.photosUrl;
  const album = event.albums[0] || null;

  const heroSrc = resolveMediaUrl(
    event.heroImageUrl || event.posterUrl || "/images/afreqa-live-crowd.jpg",
  );
  const posterSrc = event.posterUrl ? resolveMediaUrl(event.posterUrl) : null;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://afreqa.com";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicEvent",
    name: event.title,
    description: cleanDescription || event.tagline || event.title,
    startDate: event.date.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: event.venueName,
      address: event.venueAddress || "Nairobi, Kenya",
    },
    organizer: {
      "@type": "Organization",
      name: "AFREQA",
      url: appUrl,
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* 1. HERO HEADER */}
      <div className="rounded-3xl bg-[#0f1117]/90 backdrop-blur-md p-6 sm:p-12 relative overflow-hidden border border-white/10 shadow-2xl">
        <div className="absolute inset-0 z-0">
          <Image
            src={heroSrc}
            alt={event.title}
            fill
            priority
            unoptimized
            sizes="100vw"
            className="object-cover object-center opacity-30 filter brightness-75 contrast-125"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1117] via-[#0f1117]/85 to-[#0f1117]/60" />
        </div>

        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-purple-900/15 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 text-pink-400 border border-pink-500/30 text-xs font-mono font-bold tracking-widest uppercase mb-4 backdrop-blur-md">
            <span>
              {timing === "PAST"
                ? "Past Chronicle"
                : timing === "LIVE"
                  ? "Live Edition"
                  : "Official Festival Gathering"}
            </span>
          </div>

          <h1 className="font-display font-black text-3xl sm:text-6xl text-white tracking-tight">
            <span className="text-festival-gradient">{event.title}</span>
          </h1>

          {event.tagline && (
            <p className="mt-3 text-base sm:text-xl text-zinc-300 font-normal">
              {event.tagline}
            </p>
          )}

          {/* Meta strip */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 mt-6 font-mono text-xs sm:text-sm text-zinc-300">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 border border-white/10">
              <Calendar className="w-4 h-4 text-pink-400" />
              <span>
                {formatNairobiDate(event.date, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </span>
            {event.doorsOpen && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 border border-white/10">
                <Clock className="w-4 h-4 text-pink-400" />
                <span>
                  Doors: {event.doorsOpen}
                  {event.doorsClose ? ` – ${event.doorsClose}` : ""} EAT
                </span>
              </span>
            )}
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 border border-white/10">
              <MapPin className="w-4 h-4 text-zinc-400" />
              <span>{event.venueName}</span>
            </span>
          </div>

          {timing === "UPCOMING" && (
            <div className="my-8 w-full max-w-md">
              <CountdownTimer
                targetDate={event.date.toISOString()}
                eventTitle={event.title}
              />
            </div>
          )}

          {/* Actions Bar */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
            {cta.show && (
              <a
                href={`${cta.href}?placement=event_detail`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-extrabold text-sm uppercase tracking-wider shadow-lg shadow-pink-950/30 active:scale-95 transition-all"
              >
                <Ticket className="w-4 h-4" />
                <span>{cta.label}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}

            {timing !== "PAST" && (
              <a
                href={`/events/${event.slug}/calendar.ics`}
                className="flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-mono font-semibold uppercase tracking-wider transition-all"
              >
                <Download className="w-4 h-4 text-white" />
                <span>Add to Calendar (.ics)</span>
              </a>
            )}

            <a
              href={mapSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-mono font-semibold uppercase tracking-wider transition-all"
            >
              <Navigation className="w-4 h-4 text-zinc-400" />
              <span>Directions</span>
            </a>
          </div>
        </div>
      </div>

      {/* 2. POSTER & SUMMARY (ONLY IF POSTER OR DESCRIPTION EXISTS) */}
      {(posterSrc || cleanDescription || event.pastSummary) && (
        <section className="rounded-3xl bg-[#0f1117]/80 backdrop-blur-md border border-white/10 p-6 sm:p-8 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {posterSrc && (
              <div className="md:col-span-4 lg:col-span-3">
                <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
                  <Image
                    src={posterSrc}
                    alt={`${event.title} Official Artwork`}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              </div>
            )}
            <div className={posterSrc ? "md:col-span-8 lg:col-span-9 space-y-4" : "md:col-span-12 space-y-4"}>
              <span className="text-[10px] font-mono uppercase tracking-widest text-pink-400 font-bold px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20">
                {timing === "PAST" ? "Edition Chronicle" : "Official Edition Details"}
              </span>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {event.title}
              </h2>
              {event.pastSummary && (
                <p className="text-sm text-zinc-200 leading-relaxed max-w-2xl">
                  {event.pastSummary}
                </p>
              )}
              {cleanDescription && (
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl">
                  {cleanDescription}
                </p>
              )}
              {posterSrc && (
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={posterSrc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-mono text-pink-400 font-bold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>View High-Res Poster</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 2.5 GALLERY ALBUM OR EXTERNAL NIGHT PHOTOS (ONLY WHEN LINKED) */}
      {(album || externalPhotosUrl) && (
        <section className="rounded-3xl bg-gradient-to-r from-[#0f1117] via-[#141926] to-[#0f1117] border border-pink-500/30 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/15 text-pink-400 flex items-center justify-center shrink-0 border border-pink-500/30 shadow-inner">
              <Camera className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display font-bold text-xl text-white">
                Official Night Photography Archive
              </h3>
              <p className="text-xs text-zinc-300 max-w-xl">
                Relive the moments from {event.title}.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {album && (
              <Link
                href={`/gallery/${album.slug}`}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg transition-all"
              >
                <span>Open Gallery Album</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            )}
            {externalPhotosUrl && (
              <a
                href={externalPhotosUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-extrabold text-xs uppercase tracking-wider transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Open Night Photos Vault</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </section>
      )}

      {/* 3. TICKET PHASES (ONLY WHEN PHASES EXIST) */}
      {phaseStripData.length > 0 && (
        <section className="space-y-6">
          <div>
            <h2 className="font-display font-extrabold text-2xl text-afreqa-chrome-high">
              Admission Tiers &amp; Inventory
            </h2>
            <p className="text-xs font-mono text-afreqa-silver-mid mt-0.5">
              Live status synchronized with HustleSasa ticketing inventory
            </p>
          </div>
          <TicketPhaseStrip phases={phaseStripData} eventSlug={event.slug} />
        </section>
      )}

      {/* 4. LINEUP (ONLY WHEN DROPPING SOON OR SLOTS EXIST) */}
      {(isLineupDroppingSoon || hasLineup) && (
        <section className="space-y-6">
          <div>
            <h2 className="font-display font-extrabold text-2xl text-afreqa-chrome-high">
              Festival Lineup &amp; Programming
            </h2>
            <p className="text-xs font-mono text-afreqa-silver-mid mt-0.5">
              {isLineupDroppingSoon
                ? "Official roster curation in progress"
                : "Curated festival roster & stage schedules"}
            </p>
          </div>

          {isLineupDroppingSoon ? (
            <div className="rounded-3xl bg-[#0f1117]/90 border border-pink-500/30 p-8 sm:p-12 relative overflow-hidden text-center shadow-2xl backdrop-blur-md">
              <div className="relative z-10 max-w-2xl mx-auto space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-400 text-xs font-mono font-bold tracking-widest uppercase shadow">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  <span>Lineup Dropping Soon</span>
                </div>
                <h3 className="font-display font-black text-3xl sm:text-4xl text-white tracking-tight">
                  ARTIST ROSTER UNDER CURATION
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  The sonic architects are engineering the official electronic roster and stage set times for {event.title}.
                </p>
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
                  <a
                    href="https://whatsapp.com/channel/0029VbAYtdlCcW4lOTonkS0h"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition shadow-lg"
                  >
                    <span>Join WhatsApp Channel For Lineup Reveal</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {event.lineup.map((slot) => (
                <div
                  key={slot.id}
                  className="rounded-2xl bg-[#0f1117]/80 backdrop-blur-md p-6 border border-white/10 flex flex-col justify-between gap-2 group hover:border-pink-500/40 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    {(slot.setStartTime || slot.setEndTime) && (
                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-black/70 text-pink-400 border border-pink-500/30">
                        {slot.setStartTime}
                        {slot.setEndTime ? ` – ${slot.setEndTime}` : ""}
                      </span>
                    )}
                    {slot.stageName && (
                      <span className="text-[10px] font-mono text-zinc-400">
                        {slot.stageName}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-xl text-white group-hover:text-pink-400 transition-colors">
                    {slot.artist.name}
                  </h3>
                  {slot.artist.genres.length > 0 && (
                    <p className="text-xs font-mono text-pink-400/90">
                      {slot.artist.genres.join(" • ")}
                    </p>
                  )}
                  {slot.artist.bio && (
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {slot.artist.bio}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. VENUE & POLICIES (ONLY WHEN POLICY/TRANSPORT INFO EXISTS) */}
      {(event.agePolicy || event.transportInfo || event.refundPolicy) && (
        <section className="rounded-3xl bg-[#0f1117]/70 border border-white/10 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {event.agePolicy && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-pink-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Age Policy</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">{event.agePolicy}</p>
            </div>
          )}
          {event.transportInfo && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-pink-400">
                <Navigation className="w-4 h-4" />
                <span>Arrival &amp; Parking</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">{event.transportInfo}</p>
            </div>
          )}
          {event.refundPolicy && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-pink-400">
                <Ticket className="w-4 h-4" />
                <span>Ticketing Terms</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">{event.refundPolicy}</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
