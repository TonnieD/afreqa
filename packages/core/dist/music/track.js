"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildTrackEmbedUrl = buildTrackEmbedUrl;
exports.parseTrackSourceUrl = parseTrackSourceUrl;
exports.detectTrackProviderFromUrl = detectTrackProviderFromUrl;
exports.parseAnyTrackSourceUrl = parseAnyTrackSourceUrl;
exports.selectCurrentTrackPick = selectCurrentTrackPick;
exports.selectPastTrackPicks = selectPastTrackPicks;
exports.getNextMondayNairobiInput = getNextMondayNairobiInput;
const helpers_js_1 = require("../events/helpers.js");
const SPOTIFY_TRACK_ID_RE = /^[A-Za-z0-9]{15,32}$/;
const YOUTUBE_VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const SOUNDCLOUD_SEGMENT_RE = /^[A-Za-z0-9_-]{1,120}$/;
function buildTrackEmbedUrl(provider, embedId) {
    switch (provider) {
        case "SPOTIFY": {
            if (!SPOTIFY_TRACK_ID_RE.test(embedId)) {
                throw new Error("Invalid Spotify track ID");
            }
            return `https://open.spotify.com/embed/track/${embedId}?utm_source=generator&theme=0`;
        }
        case "YOUTUBE": {
            if (!YOUTUBE_VIDEO_ID_RE.test(embedId)) {
                throw new Error("Invalid YouTube video ID");
            }
            return `https://www.youtube-nocookie.com/embed/${embedId}?rel=0`;
        }
        case "SOUNDCLOUD": {
            const parsed = parseTrackSourceUrl("SOUNDCLOUD", embedId.startsWith("https://") ? embedId : `https://soundcloud.com/${embedId}`);
            if (!parsed.ok) {
                throw new Error(parsed.error);
            }
            return `https://w.soundcloud.com/player/?url=${encodeURIComponent(parsed.value.canonicalUrl)}&auto_play=false&show_teaser=false`;
        }
    }
}
function parseTrackSourceUrl(provider, rawUrl) {
    const cleaned = (0, helpers_js_1.stripControlChars)(rawUrl || "").trim();
    if (!cleaned) {
        return { ok: false, error: "Source URL is required." };
    }
    if (cleaned.length > 500) {
        return { ok: false, error: "Source URL must be 500 characters or fewer." };
    }
    let parsed;
    try {
        parsed = new URL(cleaned);
    }
    catch {
        return { ok: false, error: "Paste the full https:// link for the track." };
    }
    if (parsed.protocol !== "https:") {
        return { ok: false, error: "Only https:// links are allowed." };
    }
    if (parsed.username || parsed.password) {
        return { ok: false, error: "URLs cannot contain embedded credentials." };
    }
    const host = parsed.hostname.toLowerCase();
    if (provider === "SPOTIFY") {
        if (host === "spotify.link" || host !== "open.spotify.com") {
            return {
                ok: false,
                error: "Paste the full link (https://open.spotify.com/track/<id>); shortlinks are not allowed.",
            };
        }
        // Optional /intl-xx/ prefix before /track/<id>
        const match = parsed.pathname.match(/^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?track\/([A-Za-z0-9]{15,32})\/?$/i);
        if (!match || !match[1] || !SPOTIFY_TRACK_ID_RE.test(match[1])) {
            return {
                ok: false,
                error: "Paste a valid Spotify track URL (https://open.spotify.com/track/<id>).",
            };
        }
        const id = match[1];
        const canonicalUrl = `https://open.spotify.com/track/${id}`;
        return {
            ok: true,
            value: {
                provider: "SPOTIFY",
                embedId: id,
                canonicalUrl,
                embedUrl: buildTrackEmbedUrl("SPOTIFY", id),
            },
        };
    }
    if (provider === "SOUNDCLOUD") {
        if (host !== "soundcloud.com" && host !== "www.soundcloud.com") {
            return {
                ok: false,
                error: "Paste the full link (https://soundcloud.com/<artist>/<track>); subdomains/shortlinks are not allowed.",
            };
        }
        const parts = parsed.pathname.split("/").filter(Boolean);
        if (parts.length !== 2 ||
            !parts[0] ||
            !parts[1] ||
            parts[0].toLowerCase() === "discover" ||
            parts[1].toLowerCase() === "sets" ||
            !SOUNDCLOUD_SEGMENT_RE.test(parts[0]) ||
            !SOUNDCLOUD_SEGMENT_RE.test(parts[1])) {
            return {
                ok: false,
                error: "Paste a direct SoundCloud track link (https://soundcloud.com/<artist>/<track>).",
            };
        }
        const canonicalUrl = `https://soundcloud.com/${parts[0]}/${parts[1]}`;
        return {
            ok: true,
            value: {
                provider: "SOUNDCLOUD",
                embedId: `${parts[0]}/${parts[1]}`,
                canonicalUrl,
                embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(canonicalUrl)}&auto_play=false&show_teaser=false`,
            },
        };
    }
    if (provider === "YOUTUBE") {
        let videoId = null;
        if (host === "youtu.be") {
            const segs = parsed.pathname.split("/").filter(Boolean);
            if (segs.length === 1 && segs[0] && YOUTUBE_VIDEO_ID_RE.test(segs[0])) {
                videoId = segs[0];
            }
        }
        else if (host === "www.youtube.com" || host === "youtube.com" || host === "m.youtube.com") {
            if (parsed.pathname === "/watch") {
                const v = parsed.searchParams.get("v");
                if (v && YOUTUBE_VIDEO_ID_RE.test(v)) {
                    videoId = v;
                }
            }
            else {
                const shortsMatch = parsed.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{11})\/?$/);
                if (shortsMatch && shortsMatch[1]) {
                    videoId = shortsMatch[1];
                }
            }
        }
        if (!videoId) {
            return {
                ok: false,
                error: "Paste a valid YouTube track link (youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...).",
            };
        }
        const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
        return {
            ok: true,
            value: {
                provider: "YOUTUBE",
                embedId: videoId,
                canonicalUrl,
                embedUrl: buildTrackEmbedUrl("YOUTUBE", videoId),
            },
        };
    }
    return { ok: false, error: "Unsupported track provider." };
}
/**
 * Auto-detects the track provider from a pasted https:// track link and validates it.
 */
function detectTrackProviderFromUrl(rawUrl) {
    const cleaned = (0, helpers_js_1.stripControlChars)(rawUrl || "").trim();
    if (!cleaned)
        return null;
    let parsed;
    try {
        parsed = new URL(cleaned);
    }
    catch {
        return null;
    }
    if (parsed.protocol !== "https:")
        return null;
    const host = parsed.hostname.toLowerCase();
    if (host === "open.spotify.com")
        return "SPOTIFY";
    if (host === "soundcloud.com")
        return "SOUNDCLOUD";
    if (host === "youtube.com" ||
        host === "www.youtube.com" ||
        host === "m.youtube.com" ||
        host === "youtu.be") {
        return "YOUTUBE";
    }
    return null;
}
function parseAnyTrackSourceUrl(rawUrl) {
    const cleaned = (0, helpers_js_1.stripControlChars)(rawUrl || "").trim();
    if (!cleaned) {
        return { ok: false, error: "Paste a full Spotify, SoundCloud, or YouTube track link." };
    }
    const provider = detectTrackProviderFromUrl(cleaned);
    if (!provider) {
        return {
            ok: false,
            error: "Paste a full https:// link from open.spotify.com/track/..., soundcloud.com/..., or youtube.com/youtu.be.",
        };
    }
    return parseTrackSourceUrl(provider, cleaned);
}
function selectCurrentTrackPick(picks, now = new Date()) {
    const nowMs = now.getTime();
    const active = picks
        .filter((p) => p.status === "PUBLISHED" && new Date(p.startsAt).getTime() <= nowMs)
        .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    return active[0] ?? null;
}
function selectPastTrackPicks(picks, now = new Date(), limit = 8) {
    const nowMs = now.getTime();
    const active = picks
        .filter((p) => p.status === "PUBLISHED" && new Date(p.startsAt).getTime() <= nowMs)
        .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    return active.slice(1, 1 + limit);
}
/**
 * Returns next Monday 00:00 Africa/Nairobi formatted for datetime-local inputs.
 */
function getNextMondayNairobiInput(now = new Date()) {
    const nairobi = new Date(now.getTime() + helpers_js_1.NAIROBI_OFFSET_MS);
    const day = nairobi.getUTCDay(); // 0=Sun, 1=Mon, ...
    const daysUntilNextMonday = day === 0 ? 1 : 8 - day;
    const nextMonday = new Date(Date.UTC(nairobi.getUTCFullYear(), nairobi.getUTCMonth(), nairobi.getUTCDate() + daysUntilNextMonday, 0, 0, 0, 0));
    const yyyy = nextMonday.getUTCFullYear();
    const mm = String(nextMonday.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(nextMonday.getUTCDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}T00:00`;
}
//# sourceMappingURL=track.js.map