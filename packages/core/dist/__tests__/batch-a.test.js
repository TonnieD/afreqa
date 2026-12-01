"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const track_js_1 = require("../music/track.js");
const validation_js_1 = require("../settings/validation.js");
const seed_operational_js_1 = require("../cli/seed-operational.js");
(0, vitest_1.describe)("Batch A: Track of the Week URL parsing & embed builder", () => {
    (0, vitest_1.it)("accepts valid Spotify track URLs including locale prefix and query params", () => {
        const standard = (0, track_js_1.parseTrackSourceUrl)("SPOTIFY", "https://open.spotify.com/track/0LUpXQGq7v5r4e25wRkFz5");
        (0, vitest_1.expect)(standard.ok).toBe(true);
        if (standard.ok) {
            (0, vitest_1.expect)(standard.value.embedId).toBe("0LUpXQGq7v5r4e25wRkFz5");
            (0, vitest_1.expect)(standard.value.embedUrl).toBe("https://open.spotify.com/embed/track/0LUpXQGq7v5r4e25wRkFz5?utm_source=generator&theme=0");
        }
        const localized = (0, track_js_1.parseTrackSourceUrl)("SPOTIFY", "https://open.spotify.com/intl-fr/track/0LUpXQGq7v5r4e25wRkFz5?si=abc123");
        (0, vitest_1.expect)(localized.ok).toBe(true);
        if (localized.ok) {
            (0, vitest_1.expect)(localized.value.embedId).toBe("0LUpXQGq7v5r4e25wRkFz5");
        }
    });
    (0, vitest_1.it)("accepts valid SoundCloud and YouTube URLs", () => {
        const sc = (0, track_js_1.parseTrackSourceUrl)("SOUNDCLOUD", "https://soundcloud.com/creeds/push-up");
        (0, vitest_1.expect)(sc.ok).toBe(true);
        if (sc.ok) {
            (0, vitest_1.expect)(sc.value.embedUrl).toContain("https://w.soundcloud.com/player/?url=");
        }
        const ytWatch = (0, track_js_1.parseTrackSourceUrl)("YOUTUBE", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s");
        (0, vitest_1.expect)(ytWatch.ok).toBe(true);
        if (ytWatch.ok) {
            (0, vitest_1.expect)(ytWatch.value.embedUrl).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
        }
        const ytShort = (0, track_js_1.parseTrackSourceUrl)("YOUTUBE", "https://youtu.be/dQw4w9WgXcQ");
        (0, vitest_1.expect)(ytShort.ok).toBe(true);
        const ytShorts = (0, track_js_1.parseTrackSourceUrl)("YOUTUBE", "https://youtube.com/shorts/dQw4w9WgXcQ");
        (0, vitest_1.expect)(ytShorts.ok).toBe(true);
    });
    (0, vitest_1.it)("rejects shortlinks, subdomains, credentials, non-https, and lookalike hosts", () => {
        const hostileCases = [
            ["SPOTIFY", "https://spotify.link/abc123"],
            ["SPOTIFY", "https://open.spotify.com.evil.com/track/0LUpXQGq7v5r4e25wRkFz5"],
            ["SPOTIFY", "https://user:pass@open.spotify.com/track/0LUpXQGq7v5r4e25wRkFz5"],
            ["SPOTIFY", "http://open.spotify.com/track/0LUpXQGq7v5r4e25wRkFz5"],
            ["SPOTIFY", "javascript:alert(1)"],
            ["SPOTIFY", "data:text/html,<script>alert(1)</script>"],
            ["SPOTIFY", "https://open.spotify.com/playlist/0LUpXQGq7v5r4e25wRkFz5"],
            ["SOUNDCLOUD", "https://on.soundcloud.com/xyz123"],
            ["SOUNDCLOUD", "https://m.soundcloud.com/creeds/push-up"],
            ["SOUNDCLOUD", "https://soundcloud.com/creeds"],
            ["SOUNDCLOUD", "https://soundcloud.com/creeds/..%2fadmin"],
            ["YOUTUBE", "https://www.youtube.com/watch?v=short"],
            ["YOUTUBE", "https://evil-youtube.com/watch?v=dQw4w9WgXcQ"],
        ];
        for (const [provider, url] of hostileCases) {
            const res = (0, track_js_1.parseTrackSourceUrl)(provider, url);
            (0, vitest_1.expect)(res.ok).toBe(false);
        }
        (0, vitest_1.expect)(() => (0, track_js_1.buildTrackEmbedUrl)("SPOTIFY", "../evil")).toThrow();
        (0, vitest_1.expect)(() => (0, track_js_1.buildTrackEmbedUrl)("YOUTUBE", "bad")).toThrow();
    });
    (0, vitest_1.it)("auto-detects provider from link alone via parseAnyTrackSourceUrl", () => {
        const sp = (0, track_js_1.parseAnyTrackSourceUrl)("https://open.spotify.com/track/0LUpXQGq7v5r4e25wRkFz5");
        (0, vitest_1.expect)(sp.ok).toBe(true);
        if (sp.ok)
            (0, vitest_1.expect)(sp.value.provider).toBe("SPOTIFY");
        const sc = (0, track_js_1.parseAnyTrackSourceUrl)("https://soundcloud.com/creeds/push-up");
        (0, vitest_1.expect)(sc.ok).toBe(true);
        if (sc.ok)
            (0, vitest_1.expect)(sc.value.provider).toBe("SOUNDCLOUD");
        const yt = (0, track_js_1.parseAnyTrackSourceUrl)("https://youtu.be/dQw4w9WgXcQ");
        (0, vitest_1.expect)(yt.ok).toBe(true);
        if (yt.ok)
            (0, vitest_1.expect)(yt.value.provider).toBe("YOUTUBE");
        (0, vitest_1.expect)((0, track_js_1.parseAnyTrackSourceUrl)("https://spotify.link/abc").ok).toBe(false);
        (0, vitest_1.expect)((0, track_js_1.parseAnyTrackSourceUrl)("https://on.soundcloud.com/abc").ok).toBe(false);
        (0, vitest_1.expect)((0, track_js_1.parseAnyTrackSourceUrl)("https://evil.com/track/123").ok).toBe(false);
    });
});
(0, vitest_1.describe)("Batch A: Track selection & Nairobi Monday helper", () => {
    (0, vitest_1.it)("returns null when no picks, only drafts, or only future picks exist", () => {
        const now = new Date("2026-12-07T00:00:00+03:00");
        (0, vitest_1.expect)((0, track_js_1.selectCurrentTrackPick)([], now)).toBeNull();
        (0, vitest_1.expect)((0, track_js_1.selectCurrentTrackPick)([{ id: "1", status: "DRAFT", startsAt: "2026-12-01T00:00:00+03:00" }], now)).toBeNull();
        (0, vitest_1.expect)((0, track_js_1.selectCurrentTrackPick)([{ id: "2", status: "PUBLISHED", startsAt: "2026-12-07T00:00:01+03:00" }], now)).toBeNull();
    });
    (0, vitest_1.it)("selects the most recent published pick <= now and returns remaining past picks", () => {
        const now = new Date("2026-12-07T00:00:00+03:00");
        const picks = [
            { id: "old", status: "PUBLISHED", startsAt: "2026-11-23T00:00:00+03:00" },
            { id: "exact", status: "PUBLISHED", startsAt: "2026-12-07T00:00:00+03:00" },
            { id: "prev", status: "PUBLISHED", startsAt: "2026-11-30T00:00:00+03:00" },
            { id: "future", status: "PUBLISHED", startsAt: "2026-12-14T00:00:00+03:00" },
            { id: "draft", status: "DRAFT", startsAt: "2026-12-06T00:00:00+03:00" },
        ];
        const current = (0, track_js_1.selectCurrentTrackPick)(picks, now);
        (0, vitest_1.expect)(current?.id).toBe("exact");
        const past = (0, track_js_1.selectPastTrackPicks)(picks, now, 8);
        (0, vitest_1.expect)(past.map((p) => p.id)).toEqual(["prev", "old"]);
    });
    (0, vitest_1.it)("computes next Monday 00:00 Africa/Nairobi", () => {
        // 2026-12-01 is Tuesday in Nairobi
        const tuesday = new Date("2026-12-01T10:00:00+03:00");
        (0, vitest_1.expect)((0, track_js_1.getNextMondayNairobiInput)(tuesday)).toBe("2026-12-07T00:00");
    });
});
(0, vitest_1.describe)("Batch A: FAQ normalization & dedupe", () => {
    (0, vitest_1.it)("normalizes case and whitespace consistently", () => {
        (0, vitest_1.expect)((0, seed_operational_js_1.normalizeFaqQuestion)("  What is the   age limit?! ")).toBe("what is the age limit?!");
        (0, vitest_1.expect)((0, seed_operational_js_1.normalizeFaqQuestion)("What is the Age Limit?")).toBe("what is the age limit?");
    });
});
(0, vitest_1.describe)("Batch A: Settings & Featured Video validation", () => {
    (0, vitest_1.it)("validates YouTube/Vimeo featured video URLs and rejects unsafe ones", () => {
        (0, vitest_1.expect)((0, validation_js_1.parseFeaturedVideoUrl)("")).toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.parseFeaturedVideoUrl)("https://youtu.be/dQw4w9WgXcQ")).toEqual({
            provider: "youtube",
            providerId: "dQw4w9WgXcQ",
        });
        (0, vitest_1.expect)((0, validation_js_1.parseFeaturedVideoUrl)("https://vimeo.com/123456789")).toEqual({
            provider: "vimeo",
            providerId: "123456789",
        });
        (0, vitest_1.expect)((0, validation_js_1.parseFeaturedVideoUrl)("http://vimeo.com/123456789")).toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.parseFeaturedVideoUrl)("https://user:pass@vimeo.com/123456789")).toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.parseFeaturedVideoUrl)("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    });
    (0, vitest_1.it)("validates site.* and gallery.* settings", () => {
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("site.instagramUrl", "https://instagram.com/afreqa_")).toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("site.instagramUrl", "")).toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("site.instagramUrl", "http://instagram.com/afreqa_")).not.toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("site.contactEmail", "ops@afreqa.com")).toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("site.contactEmail", "not-an-email")).not.toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("site.contactPhone", "+254 700 000 000")).toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("site.contactPhone", "abc")).not.toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("gallery.featuredVideoTitle", "a".repeat(121))).not.toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("gallery.featuredVideoEnabled", "false")).toBeNull();
        (0, vitest_1.expect)((0, validation_js_1.validateBatchASettingValue)("gallery.featuredVideoEnabled", "yes")).not.toBeNull();
    });
});
//# sourceMappingURL=batch-a.test.js.map