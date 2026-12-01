import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@afreqa/core";
import { CommunityWeekSection } from "@/components/festival/CommunityWeekSection";
import { getPublicThisWeekCommunityListings } from "@/lib/public-events";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "EDM This Week in Nairobi | AFREQA",
  description:
    "Discover electronic dance music, techno, house, and rave listings happening across Nairobi over the next 7 days.",
  openGraph: {
    title: "EDM This Week in Nairobi | AFREQA",
    description:
      "Community-submitted electronic music events happening across Nairobi over the next 7 days.",
    type: "website",
  },
};

export default async function ThisWeekPage() {
  const now = new Date();
  let publishedEvents: Array<{
    id: string;
    slug: string;
    status: string;
    date: Date;
    doorsClose: string | null;
    isFeatured: boolean;
  }> = [];

  try {
    publishedEvents = await db.event.findMany({
      where: { status: "PUBLISHED" },
      select: {
        id: true,
        slug: true,
        status: true,
        date: true,
        doorsClose: true,
        isFeatured: true,
      },
    });
  } catch {
    publishedEvents = [];
  }

  const listings = await getPublicThisWeekCommunityListings(publishedEvents, now);

  return (
    <div className="pt-8 pb-24 space-y-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="font-display font-black text-3xl sm:text-5xl text-white uppercase tracking-tight">
          Nairobi EDM — This Week
        </h1>
        <p className="text-sm text-zinc-400 mt-2 max-w-2xl">
          Rolling 7-day guide to electronic music nights across Nairobi (EAT, UTC+3).
        </p>
      </div>

      {listings.length > 0 ? (
        <CommunityWeekSection listings={listings} showViewAllLink={false} />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#0f1117]/80 border border-white/10 p-10 text-center space-y-4">
            <p className="text-sm text-zinc-300 font-mono">
              No community listings are active for the next 7 days.
            </p>
            <Link
              href="/events"
              className="inline-flex items-center px-5 py-2.5 rounded-full bg-pink-600 hover:bg-pink-500 text-white text-xs font-extrabold uppercase tracking-wider transition"
            >
              Browse Official Afreqa Events
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
