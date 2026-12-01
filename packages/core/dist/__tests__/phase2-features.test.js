"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const helpers_js_1 = require("../events/helpers.js");
const seed_operational_js_1 = require("../cli/seed-operational.js");
(0, vitest_1.describe)("Admin display name helpers", () => {
    (0, vitest_1.it)("treats blank and legacy default names as unset (case-insensitive)", () => {
        (0, vitest_1.expect)((0, helpers_js_1.isAdminNameUnset)("")).toBe(true);
        (0, vitest_1.expect)((0, helpers_js_1.isAdminNameUnset)("   ")).toBe(true);
        (0, vitest_1.expect)((0, helpers_js_1.isAdminNameUnset)("Afreqa Administrator")).toBe(true);
        (0, vitest_1.expect)((0, helpers_js_1.isAdminNameUnset)("afreqa admin")).toBe(true);
        (0, vitest_1.expect)((0, helpers_js_1.isAdminNameUnset)("AFREQA ADMIN")).toBe(true);
        (0, vitest_1.expect)((0, helpers_js_1.isAdminNameUnset)("Tonnie")).toBe(false);
    });
    (0, vitest_1.it)("falls back to the email local-part when name is unset", () => {
        (0, vitest_1.expect)((0, helpers_js_1.getAdminDisplayName)("Afreqa Administrator", "tonnie@afreqa.com")).toBe("tonnie");
        (0, vitest_1.expect)((0, helpers_js_1.getAdminDisplayName)("afreqa admin", "ops@afreqa.com")).toBe("ops");
        (0, vitest_1.expect)((0, helpers_js_1.getAdminDisplayName)("", "dj@afreqa.com")).toBe("dj");
        (0, vitest_1.expect)((0, helpers_js_1.getAdminDisplayName)("Tonnie", "tonnie@afreqa.com")).toBe("Tonnie");
    });
    (0, vitest_1.it)("strips control characters and validates display name length", () => {
        const cleaned = (0, helpers_js_1.sanitizeDisplayName)("Ton\x00nie\x1F  D");
        (0, vitest_1.expect)(cleaned).toEqual({ ok: true, value: "Tonnie D" });
        (0, vitest_1.expect)((0, helpers_js_1.sanitizeDisplayName)("   ").ok).toBe(false);
        (0, vitest_1.expect)((0, helpers_js_1.sanitizeDisplayName)("Afreqa Admin").ok).toBe(false);
        (0, vitest_1.expect)((0, helpers_js_1.sanitizeDisplayName)("A".repeat(81)).ok).toBe(false);
    });
});
(0, vitest_1.describe)("Google Drive folder embed helpers", () => {
    (0, vitest_1.it)("extracts folder IDs from valid Google Drive URLs", () => {
        (0, vitest_1.expect)((0, helpers_js_1.extractGoogleDriveFolderId)("https://drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA?usp=sharing")).toBe("1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA");
        (0, vitest_1.expect)((0, helpers_js_1.extractGoogleDriveFolderId)("https://drive.google.com/drive/u/0/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA")).toBe("1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA");
        (0, vitest_1.expect)((0, helpers_js_1.extractGoogleDriveFolderId)("https://drive.google.com/open?id=1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA")).toBe("1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA");
    });
    (0, vitest_1.it)("rejects non-Drive URLs, http, credentials, and XSS payloads", () => {
        (0, vitest_1.expect)((0, helpers_js_1.extractGoogleDriveFolderId)("https://evil.com/drive/folders/1234567890abcdef")).toBeNull();
        (0, vitest_1.expect)((0, helpers_js_1.extractGoogleDriveFolderId)("http://drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA")).toBeNull();
        (0, vitest_1.expect)((0, helpers_js_1.extractGoogleDriveFolderId)("javascript:alert(1)")).toBeNull();
        (0, vitest_1.expect)((0, helpers_js_1.extractGoogleDriveFolderId)("https://user:pass@drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA")).toBeNull();
        (0, vitest_1.expect)((0, helpers_js_1.extractGoogleDriveFolderId)("<iframe src='x'>")).toBeNull();
    });
    (0, vitest_1.it)("builds strict embed URLs on the server", () => {
        (0, vitest_1.expect)((0, helpers_js_1.buildGoogleDriveEmbedUrl)("1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA")).toBe("https://drive.google.com/embeddedfolderview?id=1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA#grid");
    });
});
(0, vitest_1.describe)("Past Chronicles cap selection", () => {
    const events = [
        { id: "e1", slug: "e1", status: "PUBLISHED", date: new Date("2025-01-10T18:00:00+03:00"), doorsClose: "04:00" },
        { id: "e2", slug: "e2", status: "PUBLISHED", date: new Date("2025-06-10T18:00:00+03:00"), doorsClose: "04:00" },
        { id: "e3", slug: "e3", status: "PUBLISHED", date: new Date("2025-12-10T18:00:00+03:00"), doorsClose: "04:00" },
        { id: "e4", slug: "e4", status: "PUBLISHED", date: new Date("2026-03-10T18:00:00+03:00"), doorsClose: "04:00" },
        { id: "draft", slug: "draft", status: "DRAFT", date: new Date("2026-04-01T18:00:00+03:00"), doorsClose: "04:00" },
    ];
    const now = new Date("2026-05-01T12:00:00+03:00");
    (0, vitest_1.it)("clamps maxPast between 0 and 12 with default 3", () => {
        (0, vitest_1.expect)((0, helpers_js_1.parseMaxPastChronicles)(null)).toBe(3);
        (0, vitest_1.expect)((0, helpers_js_1.parseMaxPastChronicles)("-2")).toBe(0);
        (0, vitest_1.expect)((0, helpers_js_1.parseMaxPastChronicles)("99")).toBe(12);
        (0, vitest_1.expect)((0, helpers_js_1.parseMaxPastChronicles)("0")).toBe(0);
    });
    (0, vitest_1.it)("handles fewer than N, exactly N, more than N, and N=0", () => {
        (0, vitest_1.expect)((0, helpers_js_1.partitionPastChronicles)(events, 5, now).visiblePast.map((e) => e.id)).toEqual(["e4", "e3", "e2", "e1"]);
        (0, vitest_1.expect)((0, helpers_js_1.partitionPastChronicles)(events, 4, now).hiddenPast).toHaveLength(0);
        const capped3 = (0, helpers_js_1.partitionPastChronicles)(events, 3, now);
        (0, vitest_1.expect)(capped3.visiblePast.map((e) => e.id)).toEqual(["e4", "e3", "e2"]);
        (0, vitest_1.expect)(capped3.hiddenPast.map((e) => e.id)).toEqual(["e1"]);
        const capped0 = (0, helpers_js_1.partitionPastChronicles)(events, 0, now);
        (0, vitest_1.expect)(capped0.visiblePast).toHaveLength(0);
        (0, vitest_1.expect)(capped0.hiddenPast).toHaveLength(4);
    });
    (0, vitest_1.it)("respects Nairobi doorsClose rollover edge", () => {
        const overnight = [
            { id: "night", slug: "night", status: "PUBLISHED", date: new Date("2026-05-01T21:00:00+03:00"), doorsClose: "05:00" },
        ];
        // At 04:59 Nairobi on May 2 it is still LIVE
        (0, vitest_1.expect)((0, helpers_js_1.partitionPastChronicles)(overnight, 3, new Date("2026-05-02T04:59:00+03:00")).visiblePast).toHaveLength(0);
        // At 05:01 Nairobi on May 2 it is PAST
        (0, vitest_1.expect)((0, helpers_js_1.partitionPastChronicles)(overnight, 3, new Date("2026-05-02T05:01:00+03:00")).visiblePast).toHaveLength(1);
    });
});
(0, vitest_1.describe)("Community 'EDM events this week' helpers", () => {
    (0, vitest_1.it)("computes rolling 7-day Nairobi window [now, now + 7 days]", () => {
        const now = new Date("2026-11-30T14:00:00+03:00");
        const win = (0, helpers_js_1.getNairobiThisWeekWindow)(now);
        (0, vitest_1.expect)(win.start.toISOString()).toBe(now.toISOString());
        (0, vitest_1.expect)(win.end.toISOString()).toBe(new Date("2026-12-07T14:00:00+03:00").toISOString());
    });
    (0, vitest_1.it)("attributes early-morning hours (<06:00 EAT) to the same Nairobi club night", () => {
        (0, vitest_1.expect)((0, helpers_js_1.getNairobiNightKey)(new Date("2026-12-05T22:00:00+03:00"))).toBe("2026-12-05");
        (0, vitest_1.expect)((0, helpers_js_1.getNairobiNightKey)(new Date("2026-12-06T02:30:00+03:00"))).toBe("2026-12-05");
        (0, vitest_1.expect)((0, helpers_js_1.getNairobiNightKey)(new Date("2026-12-06T14:00:00+03:00"))).toBe("2026-12-06");
    });
    (0, vitest_1.it)("defaults community listing endsAt to startsAt + 8 hours", () => {
        const start = new Date("2026-12-05T20:00:00+03:00");
        (0, vitest_1.expect)((0, helpers_js_1.getCommunityEventEndTime)({ startsAt: start, endsAt: null }).toISOString()).toBe(new Date("2026-12-06T04:00:00+03:00").toISOString());
    });
    (0, vitest_1.it)("hides only listings on the same Nairobi night as a published Afreqa event when excludeAfreqaNights is true", () => {
        const now = new Date("2026-12-01T12:00:00+03:00");
        const afreqaEvents = [
            { id: "a1", slug: "a1", status: "PUBLISHED", date: new Date("2026-12-05T20:00:00+03:00"), doorsClose: "04:00" },
        ];
        const listings = [
            { id: "same-night", status: "PUBLISHED", startsAt: new Date("2026-12-05T23:00:00+03:00"), endsAt: null },
            { id: "other-night", status: "PUBLISHED", startsAt: new Date("2026-12-06T18:00:00+03:00"), endsAt: null },
        ];
        const filtered = (0, helpers_js_1.selectThisWeekCommunityEvents)(listings, {
            now,
            excludeAfreqaNights: true,
            publishedAfreqaEvents: afreqaEvents,
        });
        (0, vitest_1.expect)(filtered.map((x) => x.id)).toEqual(["other-night"]);
        const unfiltered = (0, helpers_js_1.selectThisWeekCommunityEvents)(listings, {
            now,
            excludeAfreqaNights: false,
            publishedAfreqaEvents: afreqaEvents,
        });
        (0, vitest_1.expect)(unfiltered.map((x) => x.id)).toEqual(["same-night", "other-night"]);
    });
    (0, vitest_1.it)("filters ended listings, enforces max 8, and sorts by startsAt", () => {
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
        const selected = (0, helpers_js_1.selectThisWeekCommunityEvents)(listings, { now, limit: 8 });
        (0, vitest_1.expect)(selected).toHaveLength(8);
        (0, vitest_1.expect)(selected.some((s) => s.id === "ended" || s.id === "draft")).toBe(false);
    });
    (0, vitest_1.it)("validates https-only URLs and strips control chars", () => {
        (0, vitest_1.expect)((0, helpers_js_1.validateSafeHttpsUrl)("https://ra.co/events/123").ok).toBe(true);
        (0, vitest_1.expect)((0, helpers_js_1.validateSafeHttpsUrl)("http://ra.co/events/123").ok).toBe(false);
        (0, vitest_1.expect)((0, helpers_js_1.validateSafeHttpsUrl)("javascript:alert(1)").ok).toBe(false);
        (0, vitest_1.expect)((0, helpers_js_1.validateSafeHttpsUrl)("data:text/html,<script>").ok).toBe(false);
        (0, vitest_1.expect)((0, helpers_js_1.validateSafeHttpsUrl)("https://user:pass@ra.co").ok).toBe(false);
        (0, vitest_1.expect)((0, helpers_js_1.stripControlChars)("Hello\x00World\x1B")).toBe("HelloWorld");
    });
});
(0, vitest_1.describe)("Operational seed safety (insert-if-missing vs --force-update)", () => {
    (0, vitest_1.it)("never overwrites existing rows unless --force-update and --confirm are set", async () => {
        const createMock = vitest_1.vi.fn().mockResolvedValue({ id: "created-1" });
        const updateMock = vitest_1.vi.fn().mockResolvedValue({ id: "updated-1" });
        const mockPrisma = {
            siteSetting: {
                findUnique: vitest_1.vi.fn().mockResolvedValue({ key: "chronicles.maxPast", value: "5", description: "edited" }),
                create: createMock,
                update: updateMock,
            },
            artist: {
                findUnique: vitest_1.vi.fn().mockResolvedValue({ id: "art-1", slug: "coco-kahi", name: "Edited Name", bio: "b", genres: [], isFictional: false }),
                create: createMock,
                update: updateMock,
            },
            event: {
                findUnique: vitest_1.vi.fn().mockResolvedValue({ id: "evt-1", slug: "halloween-alloy", title: "Edited Event" }),
                create: createMock,
                update: updateMock,
            },
            ticketPhase: {
                findFirst: vitest_1.vi.fn().mockResolvedValue({ id: "tp-1", name: "Rave Pass", priceKes: 9999 }),
                create: createMock,
                update: updateMock,
            },
            eventArtist: {
                findUnique: vitest_1.vi.fn().mockResolvedValue({ eventId: "evt-1", artistId: "art-1", stageName: "Edited" }),
                create: createMock,
                update: updateMock,
            },
            album: {
                findUnique: vitest_1.vi.fn().mockResolvedValue({ id: "alb-1", slug: "halloween-alloy", title: "Edited Album" }),
                create: createMock,
                update: updateMock,
            },
            faqItem: {
                findMany: vitest_1.vi.fn().mockResolvedValue([
                    { id: "faq-1", question: "What is the age restriction for Afreqa?" },
                    { id: "faq-2", question: "How do tickets work?" },
                    { id: "faq-3", question: "What is the refund policy?" },
                    { id: "faq-4", question: "What items are prohibited?" },
                    { id: "faq-5", question: "Is there parking and rideshare pickup?" },
                    { id: "faq-6", question: "Where can I purchase authentic Afreqa tickets?" },
                    { id: "faq-7", question: "What is your refund and cancellation policy?" },
                    { id: "faq-8", question: "Do ticket prices increase as the event approaches?" },
                    { id: "faq-9", question: "What is the age restriction to enter Afreqa?" },
                    { id: "faq-10", question: "What time do doors open and what time is last entry?" },
                    { id: "faq-11", question: "Are pass-outs (leaving and returning) allowed?" },
                    { id: "faq-12", question: "Is there secure parking available at the venue?" },
                    { id: "faq-13", question: "Where is the designated Uber / Bolt pick-up zone?" },
                    { id: "faq-14", question: "What items are prohibited from entering the festival grounds?" },
                    { id: "faq-15", question: "Are there medical personnel on-site?" },
                    { id: "faq-16", question: "Is free drinking water available?" },
                ]),
                findFirst: vitest_1.vi.fn().mockResolvedValue({ id: "faq-1", question: "q" }),
                create: createMock,
                update: updateMock,
            },
            partner: {
                findFirst: vitest_1.vi.fn().mockResolvedValue({ id: "p-1", name: "HustleSasa" }),
                create: createMock,
                update: updateMock,
            },
            trackOfTheWeek: {
                findFirst: vitest_1.vi.fn().mockResolvedValue({ id: "t-1", title: "Push Up", artist: "Creeds" }),
                create: createMock,
                update: updateMock,
            },
        };
        // 1. Default --confirm without --force-update: 0 updates
        const normalRun = await (0, seed_operational_js_1.runOperationalSeed)(mockPrisma, { dryRun: false, confirm: true });
        (0, vitest_1.expect)(updateMock).not.toHaveBeenCalled();
        (0, vitest_1.expect)(createMock).not.toHaveBeenCalled();
        (0, vitest_1.expect)(normalRun.skippedExisting.events).toBeGreaterThan(0);
        // 2. --dry-run --force-update: reports diffs, 0 writes
        const dryDiff = await (0, seed_operational_js_1.runOperationalSeed)(mockPrisma, { dryRun: true, confirm: false, forceUpdate: true });
        (0, vitest_1.expect)(updateMock).not.toHaveBeenCalled();
        (0, vitest_1.expect)(dryDiff.diffs.length).toBeGreaterThan(0);
        // 3. --confirm --force-update: applies updates
        await (0, seed_operational_js_1.runOperationalSeed)(mockPrisma, { dryRun: false, confirm: true, forceUpdate: true });
        (0, vitest_1.expect)(updateMock).toHaveBeenCalled();
    });
});
//# sourceMappingURL=phase2-features.test.js.map