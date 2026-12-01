"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseFeaturedVideoUrl = parseFeaturedVideoUrl;
exports.validateBatchASettingValue = validateBatchASettingValue;
/**
 * Parses and validates a YouTube or Vimeo HTTPS URL for the gallery featured video.
 * Rejects credentials, non-HTTPS protocols, and unrecognized hosts.
 */
function parseFeaturedVideoUrl(rawUrl) {
    if (!rawUrl || !rawUrl.trim())
        return null;
    let parsed;
    try {
        parsed = new URL(rawUrl.trim());
    }
    catch {
        return null;
    }
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
        return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (host === "youtu.be") {
        const id = parsed.pathname.slice(1).split("/")[0];
        if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) {
            return { provider: "youtube", providerId: id };
        }
        return null;
    }
    if (host === "www.youtube.com" || host === "youtube.com" || host === "m.youtube.com") {
        const v = parsed.searchParams.get("v");
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
            return { provider: "youtube", providerId: v };
        }
        const shortsOrEmbed = parsed.pathname.match(/^\/(?:shorts|embed)\/([a-zA-Z0-9_-]{11})(?:\/|$)/);
        if (shortsOrEmbed && shortsOrEmbed[1]) {
            return { provider: "youtube", providerId: shortsOrEmbed[1] };
        }
        return null;
    }
    if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
        const match = parsed.pathname.match(/^\/(?:video\/)?(\d{5,12})(?:\/|$)/);
        if (match && match[1]) {
            return { provider: "vimeo", providerId: match[1] };
        }
    }
    return null;
}
const HTTPS_URL_KEYS = new Set([
    "site.instagramUrl",
    "site.tiktokUrl",
    "site.xUrl",
    "site.youtubeUrl",
    "site.whatsappChannelUrl",
]);
const BOOLEAN_KEYS = new Set([
    "gallery.featuredVideoEnabled",
    "music.pastPicksVisible",
]);
function isValidHttpsUrl(raw) {
    try {
        const u = new URL(raw);
        return u.protocol === "https:" && !u.username && !u.password && Boolean(u.hostname);
    }
    catch {
        return false;
    }
}
/**
 * Validates a single SiteSetting key/value update for Batch A site, music, and gallery keys.
 * Returns null if valid, or a user-facing error message if invalid.
 */
function validateBatchASettingValue(key, value) {
    const trimmed = value.trim();
    if (HTTPS_URL_KEYS.has(key)) {
        if (!trimmed)
            return null;
        if (!isValidHttpsUrl(trimmed)) {
            return `${key} must be a valid https:// URL without credentials.`;
        }
        return null;
    }
    if (key === "site.contactEmail") {
        if (!trimmed)
            return null;
        if (trimmed.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            return "site.contactEmail must be a valid email address.";
        }
        return null;
    }
    if (key === "site.contactPhone") {
        if (!trimmed)
            return null;
        if (trimmed.length > 30 || !/^[+\d][\d\s().-]{5,24}$/.test(trimmed)) {
            return "site.contactPhone must be a valid phone number.";
        }
        return null;
    }
    if (key === "site.footerTagline") {
        if (trimmed.length > 240) {
            return "site.footerTagline must be 240 characters or fewer.";
        }
        return null;
    }
    if (key === "gallery.featuredVideoUrl") {
        if (!trimmed)
            return null;
        if (!parseFeaturedVideoUrl(trimmed)) {
            return "gallery.featuredVideoUrl must be a valid https:// YouTube or Vimeo link.";
        }
        return null;
    }
    if (key === "gallery.featuredVideoTitle") {
        if (trimmed.length > 120) {
            return "gallery.featuredVideoTitle must be 120 characters or fewer.";
        }
        return null;
    }
    if (BOOLEAN_KEYS.has(key)) {
        if (trimmed !== "true" && trimmed !== "false") {
            return `${key} must be "true" or "false".`;
        }
        return null;
    }
    return null;
}
//# sourceMappingURL=validation.js.map