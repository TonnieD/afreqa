import Link from "next/link";
import { ExternalLink, MapPin, Calendar, Music, User } from "lucide-react";
import { formatNairobiDate } from "@afreqa/core/events";
import { ShareThisWeekButton } from "./ShareThisWeekButton";

export interface PublicCommunityListing {
  id: string;
  title: string;
  organiser: string;
  venueName: string;
  area: string;
  startsAt: Date | string;
  genres: string | null;
  priceNote: string | null;
  headliner: string | null;
  performers: string[];
  ticketUrl: string | null;
  infoUrl: string | null;
}

interface CommunityWeekSectionProps {
  listings: PublicCommunityListing[];
  showViewAllLink?: boolean;
}

export function CommunityWeekSection({
  listings,
  showViewAllLink = true,
}: CommunityWeekSectionProps) {
  if (listings.length === 0) return null;

  return (
    <section
      id="this-week"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-12 scroll-mt-28"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="font-mono text-xs font-bold tracking-widest text-cyan-400 uppercase">
            Nairobi Scene
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white mt-1">
            EDM this week
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ShareThisWeekButton urlPath="/this-week" />
          {showViewAllLink && (
            <Link
              href="/this-week"
              className="text-xs font-mono font-bold text-pink-400 hover:text-white underline underline-offset-4 transition-colors"
            >
              Open full week guide
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {listings.map((item) => {
          const locationLabel = [item.venueName, item.area].filter(Boolean).join(", ");
          const performersList = Array.isArray(item.performers)
            ? item.performers.filter(Boolean)
            : [];

          return (
            <div
              key={item.id}
              className="rounded-2xl bg-[#0f1117]/80 backdrop-blur-md border border-white/10 p-5 flex flex-col justify-between gap-4 hover:border-cyan-400/40 transition"
            >
              <div className="space-y-2.5">
                {item.organiser && (
                  <div className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
                    {item.organiser}
                  </div>
                )}
                <h3 className="font-display font-bold text-base text-white leading-snug">
                  {item.title}
                </h3>

                <div className="space-y-1 text-xs text-zinc-300 font-mono">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                    <span>
                      {formatNairobiDate(item.startsAt, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: false,
                      })}
                    </span>
                  </div>
                  {locationLabel && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">{locationLabel}</span>
                    </div>
                  )}
                  {item.headliner && (
                    <div className="flex items-center gap-1.5 text-pink-300">
                      <User className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Headliner: {item.headliner}</span>
                    </div>
                  )}
                  {performersList.length > 0 && (
                    <div className="text-[11px] text-zinc-400 line-clamp-2">
                      Lineup: {performersList.join(" • ")}
                    </div>
                  )}
                  {item.genres && (
                    <div className="flex items-center gap-1.5 text-zinc-400">
                      <Music className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.genres}</span>
                    </div>
                  )}
                </div>
              </div>

              {(item.priceNote || item.ticketUrl || item.infoUrl) && (
                <div className="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
                  {item.priceNote ? (
                    <span className="text-[11px] font-mono text-zinc-300 truncate">
                      {item.priceNote}
                    </span>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-3 shrink-0">
                    {item.infoUrl && (
                      <a
                        href={item.infoUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1 text-xs font-mono font-bold text-zinc-300 hover:text-white transition"
                      >
                        <span>More info</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {item.ticketUrl && (
                      <a
                        href={item.ticketUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1 text-xs font-mono font-bold text-cyan-400 hover:text-white transition"
                      >
                        <span>Tickets</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-5 text-[11px] font-mono text-zinc-500">
        Listings are submitted by third-party organisers; Afreqa is not responsible for these events.
      </p>
    </section>
  );
}
