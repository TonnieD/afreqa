import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  formatNairobiDateTimeInput,
  getEventEndTime,
  getEventTimingState,
  getTicketCta,
  isValidHttpsUrl,
  parseNairobiDateTimeInput,
  selectHeroEvent,
  selectPastChronicles,
} from "../events/helpers.js";
import { runOperationalSeed } from "../cli/seed-operational.js";

describe("Event Timing, Hero Selection, Past Chronicles & CTA Helpers", () => {
  it("getEventEndTime rolls doorsClose to next Nairobi day when earlier than start", () => {
    // 2026-12-31 18:00 EAT -> 06:00 next day EAT (2027-01-01 03:00 UTC)
    const nyeEnd = getEventEndTime({
      date: new Date("2026-12-31T18:00:00+03:00"),
      doorsClose: "06:00",
    });
    expect(nyeEnd.toISOString()).toBe("2027-01-01T03:00:00.000Z");

    // Same-day close: 14:00 EAT -> 22:00 EAT (19:00 UTC)
    const dayEnd = getEventEndTime({
      date: new Date("2026-12-10T14:00:00+03:00"),
      doorsClose: "22:00",
    });
    expect(dayEnd.toISOString()).toBe("2026-12-10T19:00:00.000Z");

    // No doorsClose: defaults to start + 8 hours
    const defaultEnd = getEventEndTime({
      date: new Date("2025-12-20T18:00:00Z"),
      doorsClose: null,
    });
    expect(defaultEnd.toISOString()).toBe("2025-12-21T02:00:00.000Z");
  });

  it("handles midnight edge in Africa/Nairobi for hero and timing state", () => {
    const nye = {
      id: "nye",
      slug: "tomorrowland-nye",
      status: "PUBLISHED",
      date: new Date("2026-12-31T18:00:00+03:00"),
      doorsClose: "06:00",
      isFeatured: false,
    };

    // Before start (17:59 EAT)
    expect(getEventTimingState(nye, new Date("2026-12-31T17:59:00+03:00"))).toBe("UPCOMING");
    // During event after midnight (02:00 EAT on Jan 1)
    const at2AmEat = new Date("2027-01-01T02:00:00+03:00");
    expect(getEventTimingState(nye, at2AmEat)).toBe("LIVE");
    expect(selectHeroEvent([nye], at2AmEat)?.id).toBe("nye");

    // After doorsClose (06:01 EAT on Jan 1)
    const at601AmEat = new Date("2027-01-01T06:01:00+03:00");
    expect(getEventTimingState(nye, at601AmEat)).toBe("PAST");
    expect(selectHeroEvent([nye], at601AmEat)).toBeNull();
  });

  it("selectHeroEvent picks earliest current published event or featured upcoming override", () => {
    const now = new Date("2026-11-29T12:00:00+03:00");
    const past = {
      id: "past",
      slug: "past",
      status: "PUBLISHED",
      date: new Date("2026-10-24T19:00:00+03:00"),
      doorsClose: "05:00",
      isFeatured: true, // featured on past event must be ignored
    };
    const draft = {
      id: "draft",
      slug: "draft",
      status: "DRAFT",
      date: new Date("2026-12-05T18:00:00+03:00"),
      doorsClose: "02:00",
      isFeatured: true, // draft must be ignored
    };
    const early = {
      id: "early",
      slug: "early",
      status: "PUBLISHED",
      date: new Date("2026-12-10T18:00:00+03:00"),
      doorsClose: "04:00",
      isFeatured: false,
    };
    const laterFeatured = {
      id: "later-featured",
      slug: "later-featured",
      status: "PUBLISHED",
      date: new Date("2026-12-31T18:00:00+03:00"),
      doorsClose: "06:00",
      isFeatured: true,
    };

    expect(selectHeroEvent([past, draft], now)).toBeNull();
    expect(selectHeroEvent([past, draft, early], now)?.id).toBe("early");
    expect(selectHeroEvent([past, draft, early, laterFeatured], now)?.id).toBe("later-featured");
  });

  it("selectPastChronicles returns only ended PUBLISHED events newest first (excludes ARCHIVED/DRAFT)", () => {
    const now = new Date("2026-11-29T12:00:00+03:00");
    const events = [
      { id: "s25", slug: "solstice-2025", status: "PUBLISHED", date: new Date("2025-12-20T18:00:00Z"), doorsClose: null },
      { id: "hal", slug: "halloween-alloy", status: "PUBLISHED", date: new Date("2026-10-24T19:00:00+03:00"), doorsClose: "05:00" },
      { id: "arch", slug: "archived", status: "ARCHIVED", date: new Date("2026-11-01T18:00:00+03:00"), doorsClose: null },
      { id: "nye", slug: "tomorrowland-nye", status: "PUBLISHED", date: new Date("2026-12-31T18:00:00+03:00"), doorsClose: "06:00" },
    ];

    const past = selectPastChronicles(events, now);
    expect(past.map((e) => e.id)).toEqual(["hal", "s25"]);
  });

  it("getTicketCta shows Get Tickets ONLY when published, upcoming, has ON_SALE phase, and has URL", () => {
    const baseEvent = {
      slug: "tomorrowland-nye",
      status: "PUBLISHED",
      date: new Date("2026-12-31T18:00:00+03:00"),
      doorsClose: "06:00",
      externalTicketUrl: "https://afreqamusicfestival.hustlesasa.shop/",
      ticketPhases: [{ status: "SOLD_OUT" }, { status: "ON_SALE" }],
    };

    const beforeStart = new Date("2026-12-31T17:59:00+03:00");
    expect(getTicketCta(baseEvent, beforeStart).show).toBe(true);
    expect(getTicketCta(baseEvent, beforeStart).href).toBe("/go/tickets/tomorrowland-nye");

    // During live event -> no purchase button
    const duringLive = new Date("2026-12-31T20:00:00+03:00");
    expect(getTicketCta(baseEvent, duringLive).show).toBe(false);

    // Sold out -> no purchase button
    expect(
      getTicketCta({ ...baseEvent, ticketPhases: [{ status: "SOLD_OUT" }] }, beforeStart).show,
    ).toBe(false);

    // Draft -> no purchase button
    expect(getTicketCta({ ...baseEvent, status: "DRAFT" }, beforeStart).show).toBe(false);

    // Missing URL -> no purchase button
    expect(
      getTicketCta({ ...baseEvent, externalTicketUrl: "" }, beforeStart, "").show,
    ).toBe(false);
  });

  it("Nairobi datetime input helpers roundtrip UTC <-> Africa/Nairobi and validate https URLs", () => {
    const utc = parseNairobiDateTimeInput("2026-12-31T18:00");
    expect(utc.toISOString()).toBe("2026-12-31T15:00:00.000Z");
    expect(formatNairobiDateTimeInput(utc)).toBe("2026-12-31T18:00");

    expect(isValidHttpsUrl("https://drive.google.com/drive/folders/abc")).toBe(true);
    expect(isValidHttpsUrl("http://insecure.example.com")).toBe(false);
    expect(isValidHttpsUrl("")).toBe(true);
  });
});

describe("Operational Seed & Migration Guardrails", () => {
  it("runOperationalSeed refuses without --confirm and performs 0 writes on --dry-run", async () => {
    const mockPrisma = {
      siteSetting: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn(), update: vi.fn() },
      artist: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn(), update: vi.fn() },
      event: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn(), update: vi.fn() },
      ticketPhase: { findFirst: vi.fn().mockResolvedValue(null), update: vi.fn(), create: vi.fn() },
      eventArtist: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn(), update: vi.fn() },
      album: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn(), update: vi.fn() },
      faqItem: { findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn().mockResolvedValue(null), update: vi.fn(), create: vi.fn() },
      partner: { findFirst: vi.fn().mockResolvedValue(null), update: vi.fn(), create: vi.fn() },
      trackOfTheWeek: { findFirst: vi.fn().mockResolvedValue(null), update: vi.fn(), create: vi.fn() },
    };

    await expect(
      runOperationalSeed(mockPrisma as never, { dryRun: false, confirm: false }),
    ).rejects.toThrow(/--confirm/);

    const dry = await runOperationalSeed(mockPrisma as never, { dryRun: true, confirm: false });
    expect(dry.dryRun).toBe(true);
    expect(dry.counts).toEqual({
      siteSettings: 13,
      artists: 9,
      events: 3,
      ticketPhases: 5,
      eventArtists: 9,
      albums: 1,
      faqs: 16,
      partners: 3,
      tracks: 1,
    });
    expect(mockPrisma.event.create).not.toHaveBeenCalled();
    expect(mockPrisma.artist.create).not.toHaveBeenCalled();
  });

  it("runOperationalSeed --confirm inserts missing rows idempotently without touching User/Subscriber/Merch", async () => {
    const createEvent = vi.fn().mockResolvedValue({ id: "evt-1" });
    const createArtist = vi.fn().mockResolvedValue({ id: "art-1" });
    const createAlbum = vi.fn().mockResolvedValue({ id: "alb-1" });
    const mockPrisma = {
      siteSetting: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({}), update: vi.fn() },
      artist: { findUnique: vi.fn().mockResolvedValue(null), create: createArtist, update: vi.fn() },
      event: { findUnique: vi.fn().mockResolvedValue(null), create: createEvent, update: vi.fn() },
      ticketPhase: {
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn(),
        create: vi.fn().mockResolvedValue({}),
      },
      eventArtist: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({}), update: vi.fn() },
      album: { findUnique: vi.fn().mockResolvedValue(null), create: createAlbum, update: vi.fn() },
      faqItem: {
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn(),
        create: vi.fn().mockResolvedValue({}),
      },
      partner: {
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn(),
        create: vi.fn().mockResolvedValue({}),
      },
      trackOfTheWeek: {
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn(),
        create: vi.fn().mockResolvedValue({}),
      },
    };

    const res = await runOperationalSeed(mockPrisma as never, { dryRun: false, confirm: true });
    expect(res.dryRun).toBe(false);
    expect(createEvent).toHaveBeenCalledTimes(3);
    expect(createArtist).toHaveBeenCalledTimes(9);
    expect(createAlbum).toHaveBeenCalledTimes(1);
  });

  it("event CMS migration migrates HTML comment flags and cleans Event.description", () => {
    const migrationPath = path.resolve(
      __dirname,
      "../../prisma/migrations/20261129000000_event_cms_fields/migration.sql",
    );
    const sql = fs.readFileSync(migrationPath, "utf8");
    expect(sql).toContain('ADD COLUMN "heroImageUrl"');
    expect(sql).toContain('ADD COLUMN "isFeatured"');
    expect(sql).toContain('ADD COLUMN "pastSummary"');
    expect(sql).toContain('ADD COLUMN "photosUrl"');
    expect(sql).toContain('ADD COLUMN "lineupDroppingSoon"');
    expect(sql).toContain('ALTER TABLE "TicketPhase" ADD COLUMN "description"');
    expect(sql).toContain("<!-- LINEUP_DROPPING_SOON -->");
    expect(sql).toContain("<!--\\s*PHASE_DESCRIPTIONS:.*?-->");
  });

  it("refuses --confirm when Event or FaqItem rows already exist unless --allow-existing-data is passed, while --dry-run still works", async () => {
    const createMock = vi.fn().mockResolvedValue({});
    const mockPrisma = {
      siteSetting: { findUnique: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
      artist: { findUnique: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
      event: { count: vi.fn().mockResolvedValue(2), findUnique: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
      ticketPhase: { findFirst: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
      eventArtist: { findUnique: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
      album: { findUnique: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
      faqItem: { count: vi.fn().mockResolvedValue(1), findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
      partner: { findFirst: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
      trackOfTheWeek: { findFirst: vi.fn().mockResolvedValue(null), create: createMock, update: vi.fn() },
    };

    const dry = await runOperationalSeed(mockPrisma as never, { dryRun: true, confirm: false });
    expect(dry.dryRun).toBe(true);
    expect(dry.wouldRefuseExistingData).toBe(true);
    expect(createMock).not.toHaveBeenCalled();

    await expect(
      runOperationalSeed(mockPrisma as never, { dryRun: false, confirm: true }),
    ).rejects.toThrow(/--allow-existing-data/);
    expect(createMock).not.toHaveBeenCalled();

    await expect(
      runOperationalSeed(mockPrisma as never, {
        dryRun: false,
        confirm: true,
        allowExistingData: true,
      }),
    ).resolves.toMatchObject({ dryRun: false, wouldRefuseExistingData: false });
  });
});
