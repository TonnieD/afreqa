"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const helpers_js_1 = require("../events/helpers.js");
const seed_operational_js_1 = require("../cli/seed-operational.js");
(0, vitest_1.describe)("Event Timing, Hero Selection, Past Chronicles & CTA Helpers", () => {
    (0, vitest_1.it)("getEventEndTime rolls doorsClose to next Nairobi day when earlier than start", () => {
        // 2026-12-31 18:00 EAT -> 06:00 next day EAT (2027-01-01 03:00 UTC)
        const nyeEnd = (0, helpers_js_1.getEventEndTime)({
            date: new Date("2026-12-31T18:00:00+03:00"),
            doorsClose: "06:00",
        });
        (0, vitest_1.expect)(nyeEnd.toISOString()).toBe("2027-01-01T03:00:00.000Z");
        // Same-day close: 14:00 EAT -> 22:00 EAT (19:00 UTC)
        const dayEnd = (0, helpers_js_1.getEventEndTime)({
            date: new Date("2026-12-10T14:00:00+03:00"),
            doorsClose: "22:00",
        });
        (0, vitest_1.expect)(dayEnd.toISOString()).toBe("2026-12-10T19:00:00.000Z");
        // No doorsClose: defaults to start + 8 hours
        const defaultEnd = (0, helpers_js_1.getEventEndTime)({
            date: new Date("2025-12-20T18:00:00Z"),
            doorsClose: null,
        });
        (0, vitest_1.expect)(defaultEnd.toISOString()).toBe("2025-12-21T02:00:00.000Z");
    });
    (0, vitest_1.it)("handles midnight edge in Africa/Nairobi for hero and timing state", () => {
        const nye = {
            id: "nye",
            slug: "tomorrowland-nye",
            status: "PUBLISHED",
            date: new Date("2026-12-31T18:00:00+03:00"),
            doorsClose: "06:00",
            isFeatured: false,
        };
        // Before start (17:59 EAT)
        (0, vitest_1.expect)((0, helpers_js_1.getEventTimingState)(nye, new Date("2026-12-31T17:59:00+03:00"))).toBe("UPCOMING");
        // During event after midnight (02:00 EAT on Jan 1)
        const at2AmEat = new Date("2027-01-01T02:00:00+03:00");
        (0, vitest_1.expect)((0, helpers_js_1.getEventTimingState)(nye, at2AmEat)).toBe("LIVE");
        (0, vitest_1.expect)((0, helpers_js_1.selectHeroEvent)([nye], at2AmEat)?.id).toBe("nye");
        // After doorsClose (06:01 EAT on Jan 1)
        const at601AmEat = new Date("2027-01-01T06:01:00+03:00");
        (0, vitest_1.expect)((0, helpers_js_1.getEventTimingState)(nye, at601AmEat)).toBe("PAST");
        (0, vitest_1.expect)((0, helpers_js_1.selectHeroEvent)([nye], at601AmEat)).toBeNull();
    });
    (0, vitest_1.it)("selectHeroEvent picks earliest current published event or featured upcoming override", () => {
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
        (0, vitest_1.expect)((0, helpers_js_1.selectHeroEvent)([past, draft], now)).toBeNull();
        (0, vitest_1.expect)((0, helpers_js_1.selectHeroEvent)([past, draft, early], now)?.id).toBe("early");
        (0, vitest_1.expect)((0, helpers_js_1.selectHeroEvent)([past, draft, early, laterFeatured], now)?.id).toBe("later-featured");
    });
    (0, vitest_1.it)("selectPastChronicles returns only ended PUBLISHED events newest first (excludes ARCHIVED/DRAFT)", () => {
        const now = new Date("2026-11-29T12:00:00+03:00");
        const events = [
            { id: "s25", slug: "solstice-2025", status: "PUBLISHED", date: new Date("2025-12-20T18:00:00Z"), doorsClose: null },
            { id: "hal", slug: "halloween-alloy", status: "PUBLISHED", date: new Date("2026-10-24T19:00:00+03:00"), doorsClose: "05:00" },
            { id: "arch", slug: "archived", status: "ARCHIVED", date: new Date("2026-11-01T18:00:00+03:00"), doorsClose: null },
            { id: "nye", slug: "tomorrowland-nye", status: "PUBLISHED", date: new Date("2026-12-31T18:00:00+03:00"), doorsClose: "06:00" },
        ];
        const past = (0, helpers_js_1.selectPastChronicles)(events, now);
        (0, vitest_1.expect)(past.map((e) => e.id)).toEqual(["hal", "s25"]);
    });
    (0, vitest_1.it)("getTicketCta shows Get Tickets ONLY when published, upcoming, has ON_SALE phase, and has URL", () => {
        const baseEvent = {
            slug: "tomorrowland-nye",
            status: "PUBLISHED",
            date: new Date("2026-12-31T18:00:00+03:00"),
            doorsClose: "06:00",
            externalTicketUrl: "https://afreqamusicfestival.hustlesasa.shop/",
            ticketPhases: [{ status: "SOLD_OUT" }, { status: "ON_SALE" }],
        };
        const beforeStart = new Date("2026-12-31T17:59:00+03:00");
        (0, vitest_1.expect)((0, helpers_js_1.getTicketCta)(baseEvent, beforeStart).show).toBe(true);
        (0, vitest_1.expect)((0, helpers_js_1.getTicketCta)(baseEvent, beforeStart).href).toBe("/go/tickets/tomorrowland-nye");
        // During live event -> no purchase button
        const duringLive = new Date("2026-12-31T20:00:00+03:00");
        (0, vitest_1.expect)((0, helpers_js_1.getTicketCta)(baseEvent, duringLive).show).toBe(false);
        // Sold out -> no purchase button
        (0, vitest_1.expect)((0, helpers_js_1.getTicketCta)({ ...baseEvent, ticketPhases: [{ status: "SOLD_OUT" }] }, beforeStart).show).toBe(false);
        // Draft -> no purchase button
        (0, vitest_1.expect)((0, helpers_js_1.getTicketCta)({ ...baseEvent, status: "DRAFT" }, beforeStart).show).toBe(false);
        // Missing URL -> no purchase button
        (0, vitest_1.expect)((0, helpers_js_1.getTicketCta)({ ...baseEvent, externalTicketUrl: "" }, beforeStart, "").show).toBe(false);
    });
    (0, vitest_1.it)("Nairobi datetime input helpers roundtrip UTC <-> Africa/Nairobi and validate https URLs", () => {
        const utc = (0, helpers_js_1.parseNairobiDateTimeInput)("2026-12-31T18:00");
        (0, vitest_1.expect)(utc.toISOString()).toBe("2026-12-31T15:00:00.000Z");
        (0, vitest_1.expect)((0, helpers_js_1.formatNairobiDateTimeInput)(utc)).toBe("2026-12-31T18:00");
        (0, vitest_1.expect)((0, helpers_js_1.isValidHttpsUrl)("https://drive.google.com/drive/folders/abc")).toBe(true);
        (0, vitest_1.expect)((0, helpers_js_1.isValidHttpsUrl)("http://insecure.example.com")).toBe(false);
        (0, vitest_1.expect)((0, helpers_js_1.isValidHttpsUrl)("")).toBe(true);
    });
});
(0, vitest_1.describe)("Operational Seed & Migration Guardrails", () => {
    (0, vitest_1.it)("runOperationalSeed refuses without --confirm and performs 0 writes on --dry-run", async () => {
        const mockPrisma = {
            siteSetting: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: vitest_1.vi.fn(), update: vitest_1.vi.fn() },
            artist: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: vitest_1.vi.fn(), update: vitest_1.vi.fn() },
            event: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: vitest_1.vi.fn(), update: vitest_1.vi.fn() },
            ticketPhase: { findFirst: vitest_1.vi.fn().mockResolvedValue(null), update: vitest_1.vi.fn(), create: vitest_1.vi.fn() },
            eventArtist: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: vitest_1.vi.fn(), update: vitest_1.vi.fn() },
            album: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: vitest_1.vi.fn(), update: vitest_1.vi.fn() },
            faqItem: { findMany: vitest_1.vi.fn().mockResolvedValue([]), findFirst: vitest_1.vi.fn().mockResolvedValue(null), update: vitest_1.vi.fn(), create: vitest_1.vi.fn() },
            partner: { findFirst: vitest_1.vi.fn().mockResolvedValue(null), update: vitest_1.vi.fn(), create: vitest_1.vi.fn() },
            trackOfTheWeek: { findFirst: vitest_1.vi.fn().mockResolvedValue(null), update: vitest_1.vi.fn(), create: vitest_1.vi.fn() },
        };
        await (0, vitest_1.expect)((0, seed_operational_js_1.runOperationalSeed)(mockPrisma, { dryRun: false, confirm: false })).rejects.toThrow(/--confirm/);
        const dry = await (0, seed_operational_js_1.runOperationalSeed)(mockPrisma, { dryRun: true, confirm: false });
        (0, vitest_1.expect)(dry.dryRun).toBe(true);
        (0, vitest_1.expect)(dry.counts).toEqual({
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
        (0, vitest_1.expect)(mockPrisma.event.create).not.toHaveBeenCalled();
        (0, vitest_1.expect)(mockPrisma.artist.create).not.toHaveBeenCalled();
    });
    (0, vitest_1.it)("runOperationalSeed --confirm inserts missing rows idempotently without touching User/Subscriber/Merch", async () => {
        const createEvent = vitest_1.vi.fn().mockResolvedValue({ id: "evt-1" });
        const createArtist = vitest_1.vi.fn().mockResolvedValue({ id: "art-1" });
        const createAlbum = vitest_1.vi.fn().mockResolvedValue({ id: "alb-1" });
        const mockPrisma = {
            siteSetting: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: vitest_1.vi.fn().mockResolvedValue({}), update: vitest_1.vi.fn() },
            artist: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: createArtist, update: vitest_1.vi.fn() },
            event: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: createEvent, update: vitest_1.vi.fn() },
            ticketPhase: {
                findFirst: vitest_1.vi.fn().mockResolvedValue(null),
                update: vitest_1.vi.fn(),
                create: vitest_1.vi.fn().mockResolvedValue({}),
            },
            eventArtist: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: vitest_1.vi.fn().mockResolvedValue({}), update: vitest_1.vi.fn() },
            album: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: createAlbum, update: vitest_1.vi.fn() },
            faqItem: {
                findMany: vitest_1.vi.fn().mockResolvedValue([]),
                findFirst: vitest_1.vi.fn().mockResolvedValue(null),
                update: vitest_1.vi.fn(),
                create: vitest_1.vi.fn().mockResolvedValue({}),
            },
            partner: {
                findFirst: vitest_1.vi.fn().mockResolvedValue(null),
                update: vitest_1.vi.fn(),
                create: vitest_1.vi.fn().mockResolvedValue({}),
            },
            trackOfTheWeek: {
                findFirst: vitest_1.vi.fn().mockResolvedValue(null),
                update: vitest_1.vi.fn(),
                create: vitest_1.vi.fn().mockResolvedValue({}),
            },
        };
        const res = await (0, seed_operational_js_1.runOperationalSeed)(mockPrisma, { dryRun: false, confirm: true });
        (0, vitest_1.expect)(res.dryRun).toBe(false);
        (0, vitest_1.expect)(createEvent).toHaveBeenCalledTimes(3);
        (0, vitest_1.expect)(createArtist).toHaveBeenCalledTimes(9);
        (0, vitest_1.expect)(createAlbum).toHaveBeenCalledTimes(1);
    });
    (0, vitest_1.it)("event CMS migration migrates HTML comment flags and cleans Event.description", () => {
        const migrationPath = node_path_1.default.resolve(__dirname, "../../prisma/migrations/20261129000000_event_cms_fields/migration.sql");
        const sql = node_fs_1.default.readFileSync(migrationPath, "utf8");
        (0, vitest_1.expect)(sql).toContain('ADD COLUMN "heroImageUrl"');
        (0, vitest_1.expect)(sql).toContain('ADD COLUMN "isFeatured"');
        (0, vitest_1.expect)(sql).toContain('ADD COLUMN "pastSummary"');
        (0, vitest_1.expect)(sql).toContain('ADD COLUMN "photosUrl"');
        (0, vitest_1.expect)(sql).toContain('ADD COLUMN "lineupDroppingSoon"');
        (0, vitest_1.expect)(sql).toContain('ALTER TABLE "TicketPhase" ADD COLUMN "description"');
        (0, vitest_1.expect)(sql).toContain("<!-- LINEUP_DROPPING_SOON -->");
        (0, vitest_1.expect)(sql).toContain("<!--\\s*PHASE_DESCRIPTIONS:.*?-->");
    });
    (0, vitest_1.it)("refuses --confirm when Event or FaqItem rows already exist unless --allow-existing-data is passed, while --dry-run still works", async () => {
        const createMock = vitest_1.vi.fn().mockResolvedValue({});
        const mockPrisma = {
            siteSetting: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
            artist: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
            event: { count: vitest_1.vi.fn().mockResolvedValue(2), findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
            ticketPhase: { findFirst: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
            eventArtist: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
            album: { findUnique: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
            faqItem: { count: vitest_1.vi.fn().mockResolvedValue(1), findMany: vitest_1.vi.fn().mockResolvedValue([]), findFirst: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
            partner: { findFirst: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
            trackOfTheWeek: { findFirst: vitest_1.vi.fn().mockResolvedValue(null), create: createMock, update: vitest_1.vi.fn() },
        };
        const dry = await (0, seed_operational_js_1.runOperationalSeed)(mockPrisma, { dryRun: true, confirm: false });
        (0, vitest_1.expect)(dry.dryRun).toBe(true);
        (0, vitest_1.expect)(dry.wouldRefuseExistingData).toBe(true);
        (0, vitest_1.expect)(createMock).not.toHaveBeenCalled();
        await (0, vitest_1.expect)((0, seed_operational_js_1.runOperationalSeed)(mockPrisma, { dryRun: false, confirm: true })).rejects.toThrow(/--allow-existing-data/);
        (0, vitest_1.expect)(createMock).not.toHaveBeenCalled();
        await (0, vitest_1.expect)((0, seed_operational_js_1.runOperationalSeed)(mockPrisma, {
            dryRun: false,
            confirm: true,
            allowExistingData: true,
        })).resolves.toMatchObject({ dryRun: false, wouldRefuseExistingData: false });
    });
});
//# sourceMappingURL=events.test.js.map