import {
  db,
  parseMaxPastChronicles,
  partitionPastChronicles,
  selectThisWeekCommunityEvents,
  type EventSelectionInput,
} from "@afreqa/core";

export async function getMaxPastChronicles(): Promise<number> {
  try {
    const setting = await db.siteSetting.findUnique({
      where: { key: "chronicles.maxPast" },
      select: { value: true },
    });
    return parseMaxPastChronicles(setting?.value);
  } catch {
    return parseMaxPastChronicles(null);
  }
}

export async function isPastEventHiddenByCap(
  eventId: string,
  now: Date = new Date(),
): Promise<boolean> {
  const [maxPast, publishedEvents] = await Promise.all([
    getMaxPastChronicles(),
    db.event.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, slug: true, status: true, date: true, doorsClose: true, isFeatured: true },
    }),
  ]);
  const { hiddenPast } = partitionPastChronicles(publishedEvents, maxPast, now);
  return hiddenPast.some((e) => e.id === eventId);
}

export async function getPublicThisWeekCommunityListings(
  publishedEvents: EventSelectionInput[],
  now: Date = new Date(),
  limit?: number,
) {
  try {
    const settings = await db.siteSetting.findMany({
      where: { key: { in: ["community.enabled", "community.excludeAfreqaNights"] } },
      select: { key: true, value: true },
    });
    const map = new Map(settings.map((s) => [s.key, s.value]));
    if (map.get("community.enabled") === "false") {
      return [];
    }
    const excludeAfreqaNights = map.get("community.excludeAfreqaNights") !== "false";

    const listings = await db.communityEvent.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { startsAt: "asc" },
    });

    return selectThisWeekCommunityEvents(listings, {
      now,
      limit,
      excludeAfreqaNights,
      publishedAfreqaEvents: publishedEvents,
    });
  } catch {
    return [];
  }
}
