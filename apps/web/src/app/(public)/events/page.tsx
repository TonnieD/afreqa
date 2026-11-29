import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Calendar, MapPin, Ticket, ArrowUpRight, Sparkles } from "lucide-react";
import {
  db,
  formatNairobiDate,
  getEventEndTime,
  getEventTimingState,
  resolveMediaUrl,
  selectPastChronicles,
} from "@afreqa/core";
import { parseEventMetadata } from "@/lib/event-metadata";

export const revalidate = 300;

export const metadata = {
  title: "Events & Editions",
  description:
    "Browse upcoming and past electronic music festival editions by Afreqa in Nairobi, Kenya.",
};

export default async function EventsPage() {
  const now = new Date();
  let dbEvents: Array<{
    id: string;
    title: string;
    slug: string;
    tagline: string | null;
    description: string;
    pastSummary: string | null;
    posterUrl: string | null;
    photosUrl: string | null;
    date: Date;
    doorsClose: string | null;
    venueName: string;
    venueAddress: string | null;
    status: string;
    isFeatured: boolean;
    ticketPhases: Array<{
      id: string;
      name: string;
      priceKes: number | null;
      status: string;
    }>;
    albums: Array<{ slug: string }>;
  }> = [];

  try {
    dbEvents = await db.event.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { date: "asc" },
      include: {
        ticketPhases: {
          orderBy: { sortOrder: "asc" },
        },
        albums: {
          where: { visibility: "PUBLISHED" },
          select: { slug: true },
          take: 1,
        },
      },
    });
  } catch {
    // Return empty lists if DB is temporarily unavailable
  }

  const upcomingEvents = dbEvents
    .filter((e) => getEventEndTime(e).getTime() > now.getTime())
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const pastEvents = selectPastChronicles(dbEvents, now, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Page Header */}
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-cyan-400 text-xs font-mono font-bold uppercase tracking-widest mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          <span>The Gathering Calendar</span>
        </div>
        <h1 className="font-display font-black text-4xl sm:text-6xl text-white tracking-tight">
          FESTIVAL <span className="text-turquoise-gradient">EDITIONS</span>
        </h1>
        <p className="mt-4 text-zinc-300 text-sm sm:text-base leading-relaxed">
          From full-scale outdoor festival spectacles to intimate underground warehouse sessions. Explore upcoming gatherings and relive past sonic rituals.
        </p>
      </div>

      {/* UPCOMING EDITIONS */}
      <section className="mb-20">
        <div className="flex items-center gap-3 mb-8">
          <span className="w-3 h-3 rounded-full bg-pink-500 animate-pulse" />
          <h2 className="font-display font-extrabold text-2xl text-white tracking-wide">
            Upcoming Gatherings
          </h2>
        </div>

        {upcomingEvents.length === 0 ? (
          <div className="rounded-2xl bg-[#0f1117]/80 p-12 text-center border border-white/10 space-y-4">
            <p className="text-zinc-300 font-medium">Events coming soon.</p>
            <p className="text-xs text-zinc-400">
              Join the Inner Circle for earliest ticket drops and lineup announcements.
            </p>
            <Link
              href="/#subscribe"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-mono uppercase tracking-wider transition"
            >
              Join the List
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {upcomingEvents.map((evt) => {
              const timing = getEventTimingState(evt, now);
              const posterSrc = evt.posterUrl ? resolveMediaUrl(evt.posterUrl) : null;
              return (
                <div
                  key={evt.id}
                  className="rounded-3xl bg-[#0f1117]/80 backdrop-blur-md p-6 sm:p-8 border border-white/10 hover:border-pink-500/40 transition-all duration-300 shadow-xl flex flex-col justify-between group"
                >
                  <div>
                    {posterSrc && (
                      <div className="relative w-full h-48 sm:h-56 rounded-2xl overflow-hidden mb-6 border border-white/10">
                        <Image
                          src={posterSrc}
                          alt={evt.title}
                          fill
                          unoptimized
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500 filter brightness-95"
                        />
                        <div className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-mono font-bold bg-black/80 backdrop-blur-md text-pink-400 border border-pink-500/30">
                          {timing === "LIVE" ? "LIVE NOW" : "UPCOMING"}
                        </div>
                      </div>
                    )}

                    <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white group-hover:text-pink-400 transition-colors">
                      {evt.title}
                    </h3>
                    {evt.tagline && (
                      <p className="text-sm text-zinc-300 mt-1.5 font-normal">
                        {evt.tagline}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 mt-4 text-xs font-mono text-zinc-400">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-pink-400" />
                        {formatNairobiDate(evt.date)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-zinc-400" />
                        {evt.venueName}
                      </span>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between gap-4">
                    <Link
                      href={`/events/${evt.slug}`}
                      className="text-xs font-mono text-zinc-400 hover:text-white transition-colors"
                    >
                      View Schedule &amp; Lineup →
                    </Link>
                    {timing === "UPCOMING" && (
                      <a
                        href={`/go/tickets/${evt.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-pink-950/30"
                      >
                        <Ticket className="w-4 h-4" />
                        <span>Get Tickets</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* PAST CHRONICLES */}
      <section id="past" className="scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-8">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-zinc-600" />
            <h2 className="font-display font-extrabold text-2xl text-zinc-300 tracking-wide">
              Past Chronicles
            </h2>
          </div>
          {pastEvents.length > 0 && (
            <span className="text-xs font-mono text-zinc-500">
              Archive • Latest {pastEvents.length} passed{" "}
              {pastEvents.length === 1 ? "edition" : "editions"}
            </span>
          )}
        </div>

        {pastEvents.length === 0 ? (
          <div className="rounded-2xl bg-[#0f1117]/60 p-8 text-center border border-white/5">
            <p className="text-xs font-mono text-zinc-500">No past chronicles to display.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pastEvents.map((evt) => {
              const meta = parseEventMetadata(evt.description, evt.date);
              const externalPhotosUrl = evt.photosUrl || meta.photosUrl;
              const albumSlug = evt.albums[0]?.slug || null;
              const posterSrc = evt.posterUrl ? resolveMediaUrl(evt.posterUrl) : null;

              return (
                <div
                  key={evt.id}
                  className="rounded-2xl bg-[#0f1117]/80 backdrop-blur-md p-5 border border-white/10 opacity-90 hover:opacity-100 transition-opacity flex flex-col justify-between"
                >
                  <div>
                    {posterSrc && (
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden mb-4 border border-white/10">
                        <Image
                          src={posterSrc}
                          alt={evt.title}
                          fill
                          unoptimized
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover grayscale hover:grayscale-0 transition-all duration-300"
                        />
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-black/80 backdrop-blur-md text-zinc-400 border border-white/10">
                          PASSED
                        </div>
                      </div>
                    )}
                    <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">
                      Concluded Edition
                    </span>
                    <h4 className="font-display font-bold text-lg text-white mt-1">
                      {evt.title}
                    </h4>
                    <p className="text-xs font-mono text-zinc-400 mt-1">
                      {formatNairobiDate(evt.date, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}{" "}
                      • {evt.venueName}
                    </p>
                    {evt.pastSummary && (
                      <p className="text-xs text-zinc-400 mt-2 line-clamp-2">
                        {evt.pastSummary}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                    <Link
                      href={`/events/${evt.slug}`}
                      className="text-xs font-mono text-pink-400 hover:text-white transition-colors flex items-center gap-1 font-semibold"
                    >
                      <span>View Chronicle</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                    {albumSlug ? (
                      <Link
                        href={`/gallery/${albumSlug}`}
                        className="text-xs font-mono text-zinc-400 hover:text-white transition-colors flex items-center gap-1"
                      >
                        <span>Gallery Album</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    ) : externalPhotosUrl ? (
                      <a
                        href={externalPhotosUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-zinc-400 hover:text-white transition-colors flex items-center gap-1"
                      >
                        <span>Night Photos</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
