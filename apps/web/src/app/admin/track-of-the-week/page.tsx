import { requireAuth } from "@/lib/auth";
import { db } from "@afreqa/core";
import { TrackOfTheWeekManager } from "@/components/admin/TrackOfTheWeekManager";

export const dynamic = "force-dynamic";

export default async function AdminTrackOfTheWeekPage() {
  await requireAuth("events:write");

  const rows = await db.trackOfTheWeek.findMany({
    orderBy: { startsAt: "desc" },
  });

  const serialized = rows.map((r) => ({
    id: r.id,
    title: r.title,
    artist: r.artist,
    provider: r.provider,
    sourceUrl: r.sourceUrl,
    embedId: r.embedId,
    note: r.note,
    coverUrl: r.coverUrl,
    startsAt: r.startsAt.toISOString(),
    status: r.status,
  }));

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-afreqa-chrome-high/10">
        <h1 className="font-display font-extrabold text-2xl text-afreqa-chrome-high uppercase tracking-wide">
          Track of the Week
        </h1>
        <p className="text-xs text-afreqa-silver-mid mt-1 font-mono">
          Schedule weekly Spotify, SoundCloud, or YouTube track spotlights on /music
        </p>
      </div>

      <TrackOfTheWeekManager initialTracks={serialized} />
    </div>
  );
}
