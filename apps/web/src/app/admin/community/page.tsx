import { requireAuth } from "@/lib/auth";
import { db } from "@afreqa/core";
import { CommunityManager } from "@/components/admin/CommunityManager";

export const dynamic = "force-dynamic";

export default async function AdminCommunityPage() {
  await requireAuth("events:write");

  const [rows, setting] = await Promise.all([
    db.communityEvent.findMany({ orderBy: { startsAt: "asc" } }),
    db.siteSetting.findUnique({ where: { key: "community.enabled" } }),
  ]);

  const serialized = rows.map((r) => ({
    id: r.id,
    title: r.title,
    organiser: r.organiser,
    venueName: r.venueName,
    area: r.area,
    startsAt: r.startsAt.toISOString(),
    endsAt: r.endsAt ? r.endsAt.toISOString() : null,
    genres: r.genres,
    priceNote: r.priceNote,
    headliner: r.headliner,
    performers: r.performers,
    ticketUrl: r.ticketUrl,
    infoUrl: r.infoUrl,
    status: r.status,
  }));

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-afreqa-chrome-high/10">
        <h1 className="font-display font-extrabold text-2xl text-afreqa-chrome-high uppercase tracking-wide">
          EDM Events This Week
        </h1>
        <p className="text-xs text-afreqa-silver-mid mt-1 font-mono">
          Manage third-party Nairobi EDM community listings (text-only, Nairobi GMT+3)
        </p>
      </div>

      <CommunityManager
        initialListings={serialized}
        communityEnabled={setting?.value !== "false"}
      />
    </div>
  );
}
