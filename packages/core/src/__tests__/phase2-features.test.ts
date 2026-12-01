import { describe, it, expect, vi } from "vitest";
import {
  buildGoogleDriveEmbedUrl,
  extractGoogleDriveFolderId,
  getAdminDisplayName,
  getCommunityEventEndTime,
  getNairobiNightKey,
  getNairobiThisWeekWindow,
  isAdminNameUnset,
  parseMaxPastChronicles,
  partitionPastChronicles,
  sanitizeDisplayName,
  selectThisWeekCommunityEvents,
  stripControlChars,
  validateSafeHttpsUrl,
} from "../events/helpers.js";
import { runOperationalSeed } from "../cli/seed-operational.js";

describe("Admin display name helpers", () => {
  it("treats blank and legacy default names as unset (case-insensitive)", () => {
    expect(isAdminNameUnset("")).toBe(true);
    expect(isAdminNameUnset("   ")).toBe(true);
    expect(isAdminNameUnset("Afreqa Administrator")).toBe(true);
    expect(isAdminNameUnset("afreqa admin")).toBe(true);
    expect(isAdminNameUnset("AFREQA ADMIN")).toBe(true);
    expect(isAdminNameUnset("Tonnie")).toBe(false);
  });

  it("falls back to the email local-part when name is unset", () => {
    expect(getAdminDisplayName("Afreqa Administrator", "tonnie@afreqa.com")).toBe("tonnie");
    expect(getAdminDisplayName("afreqa admin", "ops@afreqa.com")).toBe("ops");
    expect(getAdminDisplayName("", "dj@afreqa.com")).toBe("dj");
    expect(getAdminDisplayName("Tonnie", "tonnie@afreqa.com")).toBe("Tonnie");
  });

  it("strips control characters and validates display name length", () => {
    const cleaned = sanitizeDisplayName("Ton\x00nie\x1F  D");
    expect(cleaned).toEqual({ ok: true, value: "Tonnie D" });
    expect(sanitizeDisplayName("   ").ok).toBe(false);
    expect(sanitizeDisplayName("Afreqa Admin").ok).toBe(false);
    expect(sanitizeDisplayName("A".repeat(81)).ok).toBe(false);
  });
});

describe("Google Drive folder embed helpers", () => {
  it("extracts folder IDs from valid Google Drive URLs", () => {
    expect(
      extractGoogleDriveFolderId(
        "https://drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA?usp=sharing",
      ),
    ).toBe("1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA");
    expect(
      extractGoogleDriveFolderId(
        "https://drive.google.com/drive/u/0/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA",
      ),
    ).toBe("1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA");
    expect(
      extractGoogleDriveFolderId(
        "https://drive.google.com/open?id=1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA",
      ),
    ).toBe("1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA");
  });

  it("rejects non-Drive URLs, http, credentials, and XSS payloads", () => {
    expect(extractGoogleDriveFolderId("https://evil.com/drive/folders/1234567890abcdef")).toBeNull();
    expect(extractGoogleDriveFolderId("http://drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA")).toBeNull();
    expect(extractGoogleDriveFolderId("javascript:alert(1)")).toBeNull();
    expect(extractGoogleDriveFolderId("https://user:pass@drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA")).toBeNull();
    expect(extractGoogleDriveFolderId("<iframe src='x'>")).toBeNull();
  });

  it("builds strict embed URLs on the server", () => {
    expect(buildGoogleDriveEmbedUrl("1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA")).toBe(
      "https://drive.google.com/embeddedfolderview?id=1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA#grid",
    );
  });
});

describe("Past Chronicles cap selection", () => {
  const events = [
    { id: "e1", slug: "e1", status: "PUBLISHED", date: new Date("2025-01-10T18:00:00+03:00"), doorsClose: "04:00" },
    { id: "e2", slug: "e2", status: "PUBLISHED", date: new Date("2025-06-10T18:00:00+03:00"), doorsClose: "04:00" },
    { id: "e3", slug: "e3", status: "PUBLISHED", date: new Date("2025-12-10T18:00:00+03:00"), doorsClose: "04:00" },
    { id: "e4", slug: "e4", status: "PUBLISHED", date: new Date("2026-03-10T18:00:00+03:00"), doorsClose: "04:00" },
    { id: "draft", slug: "draft", status: "DRAFT", date: new Date("2026-04-01T18:00:00+03:00"), doorsClose: "04:00" },
  ];
  const now = new Date("2026-05-01T12:00:00+03:00");

  it("clamps maxPast between 0 and 12 with default 3", () => {
    expect(parseMaxPastChronicles(null)).toBe(3);
    expect(parseMaxPastChronicles("-2")).toBe(0);
    expect(parseMaxPastChronicles("99")).toBe(12);
    expect(parseMaxPastChronicles("0")).toBe(0);
  });

  it("handles fewer than N, exactly N, more than N, and N=0", () => {
    expect(partitionPastChronicles(events, 5, now).visiblePast.map((e) => e.id)).toEqual(["e4", "e3", "e2", "e1"]);
    expect(partitionPastChronicles(events, 4, now).hiddenPast).toHaveLength(0);

    const capped3 = partitionPastChronicles(events, 3, now);
    expect(capped3.visiblePast.map((e) => e.id)).toEqual(["e4", "e3", "e2"]);
    expect(capped3.hiddenPast.map((e) => e.id)).toEqual(["e1"]);

    const capped0 = partitionPastChronicles(events, 0, now);
    expect(capped0.visiblePast).toHaveLength(0);
    expect(capped0.hiddenPast).toHaveLength(4);
  });

  it("respects Nairobi doorsClose rollover edge", () => {
    const overnight = [
      { id: "night", slug: "night", status: "PUBLISHED", date: new Date("2026-05-01T21:00:00+03:00"), doorsClose: "05:00" },
    ];
    // At 04:59 Nairobi on May 2 it is still LIVE
    expect(partitionPastChronicles(overnight, 3, new Date("2026-05-02T04:59:00+03:00")).visiblePast).toHaveLength(0);
    // At 05:01 Nairobi on May 2 it is PAST
    expect(partitionPastChronicles(overnight, 3, new Date("2026-05-02T05:01:00+03:00")).visiblePast).toHaveLength(1);
  });
});

describe("Community 'EDM events this week' helpers", () => {
  it("computes rolling 7-day Nairobi window [now, now + 7 days]", () => {
    const now = new Date("2026-11-30T14:00:00+03:00");
    const win = getNairobiThisWeekWindow(now);
    expect(win.start.toISOString()).toBe(now.toISOString());
    expect(win.end.toISOString()).toBe(new Date("2026-12-07T14:00:00+03:00").toISOString());
  });

  it("attributes early-morning hours (<06:00 EAT) to the same Nairobi club night", () => {
    expect(getNairobiNightKey(new Date("2026-12-05T22:00:00+03:00"))).toBe("2026-12-05");
    expect(getNairobiNightKey(new Date("2026-12-06T02:30:00+03:00"))).toBe("2026-12-05");
    expect(getNairobiNightKey(new Date("2026-12-06T14:00:00+03:00"))).toBe("2026-12-06");
  });

  it("defaults community listing endsAt to startsAt + 8 hours", () => {
    const start = new Date("2026-12-05T20:00:00+03:00");
    expect(getCommunityEventEndTime({ startsAt: start, endsAt: null }).toISOString()).toBe(
      new Date("2026-12-06T04:00:00+03:00").toISOString(),
    );
  });

  it("hides only listings on the same Nairobi night as a published Afreqa event when excludeAfreqaNights is true", () => {
    const now = new Date("2026-12-01T12:00:00+03:00");
    const afreqaEvents = [
      { id: "a1", slug: "a1", status: "PUBLISHED", date: new Date("2026-12-05T20:00:00+03:00"), doorsClose: "04:00" },
    ];
    const listings = [
      { id: "same-night", status: "PUBLISHED", startsAt: new Date("2026-12-05T23:00:00+03:00"), endsAt: null },
      { id: "other-night", status: "PUBLISHED", startsAt: new Date("2026-12-06T18:00:00+03:00"), endsAt: null },
    ];
    const filtered = selectThisWeekCommunityEvents(listings, {
      now,
      excludeAfreqaNights: true,
      publishedAfreqaEvents: afreqaEvents,
    });
    expect(filtered.map((x) => x.id)).toEqual(["other-night"]);

    const unfiltered = selectThisWeekCommunityEvents(listings, {
      now,
      excludeAfreqaNights: false,
      publishedAfreqaEvents: afreqaEvents,
    });
    expect(unfiltered.map((x) => x.id)).toEqual(["same-night", "other-night"]);
  });

  it("filters ended listings, enforces max 8, and sorts by startsAt", () => {
    const now = new Date("2026-12-05T18:00:00+03:00");
    const listings = [
      { id: "ended", status: "PUBLISHED", startsAt: new Date("2026-12-04T14:00:00+03:00"), endsAt: new Date("2026-12-05T02:00:00+03:00") },
      { id: "draft", status: "DRAFT", startsAt: new Date("2026-12-05T22:00:00+03:00"), endsAt: null },
      ...Array.from({ length: 10 }, (_, i) => ({
        id: `live-${i}`,
        status: "PUBLISHED",
        startsAt: new Date(`2026-12-06T${String(12 + i).padStart(2, "0")}:00:00+03:00`),
        endsAt: null,
      })),
    ];
    const selected = selectThisWeekCommunityEvents(listings, { now, limit: 8 });
    expect(selected).toHaveLength(8);
    expect(selected.some((s) => s.id === "ended" || s.id === "draft")).toBe(false);
  });

  it("validates https-only URLs and strips control chars", () => {
    expect(validateSafeHttpsUrl("https://ra.co/events/123").ok).toBe(true);
    expect(validateSafeHttpsUrl("http://ra.co/events/123").ok).toBe(false);
    expect(validateSafeHttpsUrl("javascript:alert(1)").ok).toBe(false);
    expect(validateSafeHttpsUrl("data:text/html,<script>").ok).toBe(false);
    expect(validateSafeHttpsUrl("https://user:pass@ra.co").ok).toBe(false);
    expect(stripControlChars("Hello\x00World\x1B")).toBe("HelloWorld");
  });
});

describe("Operational seed safety (insert-if-missing vs --force-update)", () => {
  it("never overwrites existing rows unless --force-update and --confirm are set", async () => {
    const createMock = vi.fn().mockResolvedValue({ id: "created-1" });
    const updateMock = vi.fn().mockResolvedValue({ id: "updated-1" });

    const mockPrisma = {
      siteSetting: {
        findUnique: vi.fn().mockResolvedValue({ key: "chronicles.maxPast", value: "5", description: "edited" }),
        create: createMock,
        update: updateMock,
      },
      artist: {
        findUnique: vi.fn().mockResolvedValue({ id: "art-1", slug: "coco-kahi", name: "Edited Name", bio: "b", genres: [], isFictional: false }),
        create: createMock,
        update: updateMock,
      },
      event: {
        findUnique: vi.fn().mockResolvedValue({ id: "evt-1", slug: "halloween-alloy", title: "Edited Event" }),
        create: createMock,
        update: updateMock,
      },
      ticketPhase: {
        findFirst: vi.fn().mockResolvedValue({ id: "tp-1", name: "Rave Pass", priceKes: 9999 }),
        create: createMock,
        update: updateMock,
      },
      eventArtist: {
        findUnique: vi.fn().mockResolvedValue({ eventId: "evt-1", artistId: "art-1", stageName: "Edited" }),
        create: createMock,
        update: updateMock,
      },
      album: {
        findUnique: vi.fn().mockResolvedValue({ id: "alb-1", slug: "halloween-alloy", title: "Edited Album" }),
        create: createMock,
        update: updateMock,
      },
      faqItem: {
        findFirst: vi.fn().mockResolvedValue({ id: "faq-1", question: "q" }),
        create: createMock,
        update: updateMock,
      },
      partner: {
        findFirst: vi.fn().mockResolvedValue({ id: "p-1", name: "HustleSasa" }),
        create: createMock,
        update: updateMock,
      },
    } as unknown as Parameters<typeof runOperationalSeed>[0];

    // 1. Default --confirm without --force-update: 0 updates
    const normalRun = await runOperationalSeed(mockPrisma, { dryRun: false, confirm: true });
    expect(updateMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
    expect(normalRun.skippedExisting.events).toBeGreaterThan(0);

    // 2. --dry-run --force-update: reports diffs, 0 writes
    const dryDiff = await runOperationalSeed(mockPrisma, { dryRun: true, confirm: false, forceUpdate: true });
    expect(updateMock).not.toHaveBeenCalled();
    expect(dryDiff.diffs.length).toBeGreaterThan(0);

    // 3. --confirm --force-update: applies updates
    await runOperationalSeed(mockPrisma, { dryRun: false, confirm: true, forceUpdate: true });
    expect(updateMock).toHaveBeenCalled();
  });
});
