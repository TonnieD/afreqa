import { ExternalLink, MapPin, Calendar, Music } from "lucide-react";
import { formatNairobiDate } from "@afreqa/core/events";

export interface PublicCommunityListing {
  id: string;
  title: string;
  organiser: string;
  venueName: string;
  area: string;
  startsAt: Date | string;
  genres: string | null;
  priceNote: string | null;
  linkUrl: string;
}

interface CommunityWeekendSectionProps {
  listings: PublicCommunityListing[];
}

export function CommunityWeekendSection({ listings }: CommunityWeekendSectionProps) {
  if (listings.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="font-mono text-xs font-bold tracking-widest text-cyan-400 uppercase">
            Nairobi Scene
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white mt-1">
            EDM this weekend
          </h2>
        </div>
        <span className="text-xs font-mono text-zinc-400">
          Fri 12:00 – Sun 23:59 EAT
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {listings.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl bg-[#0f1117]/80 backdrop-blur-md border border-white/10 p-5 flex flex-col justify-between gap-4 hover:border-cyan-400/40 transition"
          >
            <div className="space-y-2.5">
              <div className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
                {item.organiser}
              </div>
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
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span className="truncate">
                    {item.venueName}, {item.area}
                  </span>
                </div>
                {item.genres && (
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <Music className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.genres}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-zinc-400 truncate">
                {item.priceNote || "See link"}
              </span>
              <a
                href={item.linkUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1 text-xs font-mono font-bold text-cyan-400 hover:text-white transition shrink-0"
              >
                <span>Details</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-[11px] font-mono text-zinc-500">
        Listings are submitted by third-party organisers; Afreqa is not responsible for these events.
      </p>
    </section>
  );
}
