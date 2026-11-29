import {
  db,
  getNairobiWeekendWindow,
  hasAfreqaWeekendOverlap,
  parseMaxPastChronicles,
  partitionPastChronicles,
  selectWeekendCommunityEvents,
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

export async function getPublicWeekendCommunityListings(
  publishedEvents: EventSelectionInput[],
  now: Date = new Date(),
) {
  try {
    const enabledSetting = await db.siteSetting.findUnique({
      where: { key: "community.enabled" },
      select: { value: true },
    });
    if (enabledSetting?.value === "false") {
      return [];
    }

    const window = getNairobiWeekendWindow(now);
    if (hasAfreqaWeekendOverlap(publishedEvents, window)) {
      return [];
    }

    const listings = await db.communityEvent.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { startsAt: "asc" },
    });

    return selectWeekendCommunityEvents(listings, now, 8);
  } catch {
    return [];
  }
}
