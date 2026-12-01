import { describe, it, expect } from "vitest";
import {
  parseTrackSourceUrl,
  parseAnyTrackSourceUrl,
  buildTrackEmbedUrl,
  selectCurrentTrackPick,
  selectPastTrackPicks,
  getNextMondayNairobiInput,
} from "../music/track.js";
import {
  parseFeaturedVideoUrl,
  validateBatchASettingValue,
} from "../settings/validation.js";
import { normalizeFaqQuestion } from "../cli/seed-operational.js";

describe("Batch A: Track of the Week URL parsing & embed builder", () => {
  it("accepts valid Spotify track URLs including locale prefix and query params", () => {
    const standard = parseTrackSourceUrl(
      "SPOTIFY",
      "https://open.spotify.com/track/0LUpXQGq7v5r4e25wRkFz5",
    );
    expect(standard.ok).toBe(true);
    if (standard.ok) {
      expect(standard.value.embedId).toBe("0LUpXQGq7v5r4e25wRkFz5");
      expect(standard.value.embedUrl).toBe(
        "https://open.spotify.com/embed/track/0LUpXQGq7v5r4e25wRkFz5?utm_source=generator&theme=0",
      );
    }

    const localized = parseTrackSourceUrl(
      "SPOTIFY",
      "https://open.spotify.com/intl-fr/track/0LUpXQGq7v5r4e25wRkFz5?si=abc123",
    );
    expect(localized.ok).toBe(true);
    if (localized.ok) {
      expect(localized.value.embedId).toBe("0LUpXQGq7v5r4e25wRkFz5");
    }
  });

  it("accepts valid SoundCloud and YouTube URLs", () => {
    const sc = parseTrackSourceUrl("SOUNDCLOUD", "https://soundcloud.com/creeds/push-up");
    expect(sc.ok).toBe(true);
    if (sc.ok) {
      expect(sc.value.embedUrl).toContain("https://w.soundcloud.com/player/?url=");
    }

    const ytWatch = parseTrackSourceUrl(
      "YOUTUBE",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s",
    );
    expect(ytWatch.ok).toBe(true);
    if (ytWatch.ok) {
      expect(ytWatch.value.embedUrl).toBe(
        "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0",
      );
    }

    const ytShort = parseTrackSourceUrl("YOUTUBE", "https://youtu.be/dQw4w9WgXcQ");
    expect(ytShort.ok).toBe(true);

    const ytShorts = parseTrackSourceUrl(
      "YOUTUBE",
      "https://youtube.com/shorts/dQw4w9WgXcQ",
    );
    expect(ytShorts.ok).toBe(true);
  });

  it("rejects shortlinks, subdomains, credentials, non-https, and lookalike hosts", () => {
    const hostileCases: Array<[Parameters<typeof parseTrackSourceUrl>[0], string]> = [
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
      const res = parseTrackSourceUrl(provider, url);
      expect(res.ok).toBe(false);
    }

    expect(() => buildTrackEmbedUrl("SPOTIFY", "../evil")).toThrow();
    expect(() => buildTrackEmbedUrl("YOUTUBE", "bad")).toThrow();
  });

  it("auto-detects provider from link alone via parseAnyTrackSourceUrl", () => {
    const sp = parseAnyTrackSourceUrl("https://open.spotify.com/track/0LUpXQGq7v5r4e25wRkFz5");
    expect(sp.ok).toBe(true);
    if (sp.ok) expect(sp.value.provider).toBe("SPOTIFY");

    const sc = parseAnyTrackSourceUrl("https://soundcloud.com/creeds/push-up");
    expect(sc.ok).toBe(true);
    if (sc.ok) expect(sc.value.provider).toBe("SOUNDCLOUD");

    const yt = parseAnyTrackSourceUrl("https://youtu.be/dQw4w9WgXcQ");
    expect(yt.ok).toBe(true);
    if (yt.ok) expect(yt.value.provider).toBe("YOUTUBE");

    expect(parseAnyTrackSourceUrl("https://spotify.link/abc").ok).toBe(false);
    expect(parseAnyTrackSourceUrl("https://on.soundcloud.com/abc").ok).toBe(false);
    expect(parseAnyTrackSourceUrl("https://evil.com/track/123").ok).toBe(false);
  });
});

describe("Batch A: Track selection & Nairobi Monday helper", () => {
  it("returns null when no picks, only drafts, or only future picks exist", () => {
    const now = new Date("2026-12-07T00:00:00+03:00");
    expect(selectCurrentTrackPick([], now)).toBeNull();
    expect(
      selectCurrentTrackPick(
        [{ id: "1", status: "DRAFT", startsAt: "2026-12-01T00:00:00+03:00" }],
        now,
      ),
    ).toBeNull();
    expect(
      selectCurrentTrackPick(
        [{ id: "2", status: "PUBLISHED", startsAt: "2026-12-07T00:00:01+03:00" }],
        now,
      ),
    ).toBeNull();
  });

  it("selects the most recent published pick <= now and returns remaining past picks", () => {
    const now = new Date("2026-12-07T00:00:00+03:00");
    const picks = [
      { id: "old", status: "PUBLISHED", startsAt: "2026-11-23T00:00:00+03:00" },
      { id: "exact", status: "PUBLISHED", startsAt: "2026-12-07T00:00:00+03:00" },
      { id: "prev", status: "PUBLISHED", startsAt: "2026-11-30T00:00:00+03:00" },
      { id: "future", status: "PUBLISHED", startsAt: "2026-12-14T00:00:00+03:00" },
      { id: "draft", status: "DRAFT", startsAt: "2026-12-06T00:00:00+03:00" },
    ];

    const current = selectCurrentTrackPick(picks, now);
    expect(current?.id).toBe("exact");

    const past = selectPastTrackPicks(picks, now, 8);
    expect(past.map((p) => p.id)).toEqual(["prev", "old"]);
  });

  it("computes next Monday 00:00 Africa/Nairobi", () => {
    // 2026-12-01 is Tuesday in Nairobi
    const tuesday = new Date("2026-12-01T10:00:00+03:00");
    expect(getNextMondayNairobiInput(tuesday)).toBe("2026-12-07T00:00");
  });
});

describe("Batch A: FAQ normalization & dedupe", () => {
  it("normalizes case and whitespace consistently", () => {
    expect(normalizeFaqQuestion("  What is the   age limit?! ")).toBe("what is the age limit?!");
    expect(normalizeFaqQuestion("What is the Age Limit?")).toBe("what is the age limit?");
  });
});

describe("Batch A: Settings & Featured Video validation", () => {
  it("validates YouTube/Vimeo featured video URLs and rejects unsafe ones", () => {
    expect(parseFeaturedVideoUrl("")).toBeNull();
    expect(parseFeaturedVideoUrl("https://youtu.be/dQw4w9WgXcQ")).toEqual({
      provider: "youtube",
      providerId: "dQw4w9WgXcQ",
    });
    expect(parseFeaturedVideoUrl("https://vimeo.com/123456789")).toEqual({
      provider: "vimeo",
      providerId: "123456789",
    });
    expect(parseFeaturedVideoUrl("http://vimeo.com/123456789")).toBeNull();
    expect(parseFeaturedVideoUrl("https://user:pass@vimeo.com/123456789")).toBeNull();
    expect(parseFeaturedVideoUrl("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
  });

  it("validates site.* and gallery.* settings", () => {
    expect(validateBatchASettingValue("site.instagramUrl", "https://instagram.com/afreqa_")).toBeNull();
    expect(validateBatchASettingValue("site.instagramUrl", "")).toBeNull();
    expect(validateBatchASettingValue("site.instagramUrl", "http://instagram.com/afreqa_")).not.toBeNull();
    expect(validateBatchASettingValue("site.contactEmail", "ops@afreqa.com")).toBeNull();
    expect(validateBatchASettingValue("site.contactEmail", "not-an-email")).not.toBeNull();
    expect(validateBatchASettingValue("site.contactPhone", "+254 700 000 000")).toBeNull();
    expect(validateBatchASettingValue("site.contactPhone", "abc")).not.toBeNull();
    expect(validateBatchASettingValue("gallery.featuredVideoTitle", "a".repeat(121))).not.toBeNull();
    expect(validateBatchASettingValue("gallery.featuredVideoEnabled", "false")).toBeNull();
    expect(validateBatchASettingValue("gallery.featuredVideoEnabled", "yes")).not.toBeNull();
  });
});
