"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_CHRISTMAS_ENDS_AT = exports.DEFAULT_CHRISTMAS_STARTS_AT = exports.DEFAULT_SEASON = exports.SUPPORTED_SEASONS = void 0;
exports.isPreviewOrDevEnv = isPreviewOrDevEnv;
exports.canWriteThemeSettings = canWriteThemeSettings;
exports.validateThemeSettingsPatch = validateThemeSettingsPatch;
exports.getActiveSeason = getActiveSeason;
exports.SUPPORTED_SEASONS = ["christmas"];
exports.DEFAULT_SEASON = "christmas";
exports.DEFAULT_CHRISTMAS_STARTS_AT = "2026-12-20T00:00:00+03:00";
exports.DEFAULT_CHRISTMAS_ENDS_AT = "2027-01-03T23:59:59+03:00";
function normalizeSeason(raw) {
    if (!raw)
        return null;
    const val = raw.trim().toLowerCase();
    if (exports.SUPPORTED_SEASONS.includes(val)) {
        return val;
    }
    return null;
}
function isPreviewOrDevEnv(env) {
    if (env.VERCEL_ENV === "production")
        return false;
    return env.VERCEL_ENV === "preview" || env.NODE_ENV === "development";
}
function canWriteThemeSettings(userRole, env) {
    if (env.SEASONAL_THEME_ADMIN_UI !== "true") {
        return {
            ok: false,
            status: 403,
            error: "Seasonal theme administration is disabled.",
        };
    }
    if (userRole !== "SUPER_ADMIN") {
        return {
            ok: false,
            status: 403,
            error: "Only SUPER_ADMIN may update seasonal theme settings.",
        };
    }
    if (isPreviewOrDevEnv(env)) {
        return {
            ok: false,
            status: 403,
            error: "Seasonal theme settings cannot be written in preview or development environments.",
        };
    }
    return { ok: true };
}
function validateThemeSettingsPatch(input) {
    const mode = typeof input.mode === "string" ? input.mode.trim().toLowerCase() : "";
    if (mode !== "auto" && mode !== "on" && mode !== "off") {
        return { ok: false, error: "theme.mode must be auto, on, or off." };
    }
    const season = typeof input.season === "string" ? input.season.trim().toLowerCase() : "";
    if (!exports.SUPPORTED_SEASONS.includes(season)) {
        return { ok: false, error: "Unsupported seasonal theme." };
    }
    const startsAt = typeof input.startsAt === "string" ? input.startsAt.trim() : "";
    const endsAt = typeof input.endsAt === "string" ? input.endsAt.trim() : "";
    const startMs = new Date(startsAt).getTime();
    const endMs = new Date(endsAt).getTime();
    if (!startsAt || !endsAt || Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
        return { ok: false, error: "theme.startsAt and theme.endsAt must form a valid date range." };
    }
    return {
        ok: true,
        data: { mode: mode, season, startsAt, endsAt },
    };
}
/**
 * Resolves the currently active seasonal theme.
 * Missing (undefined/null) settings fall back to code defaults.
 * Present-but-malformed settings fail closed (return null).
 * THEME_DISABLE=true forces the season off in every environment.
 * SEASON_OVERRIDE is honoured ONLY in Vercel Preview or local development.
 */
function getActiveSeason(now, settings = {}, env = {}) {
    if (env.THEME_DISABLE === "true") {
        return null;
    }
    if (Number.isNaN(now.getTime())) {
        return null;
    }
    if (isPreviewOrDevEnv(env)) {
        const override = normalizeSeason(env.SEASON_OVERRIDE);
        if (override) {
            return override;
        }
    }
    // Missing row (undefined/null) falls back to DEFAULT_SEASON; present-but-invalid fails closed.
    const hasSeasonRow = settings.season !== undefined && settings.season !== null;
    const season = hasSeasonRow ? normalizeSeason(settings.season) : exports.DEFAULT_SEASON;
    if (!season) {
        return null;
    }
    const hasModeRow = settings.mode !== undefined && settings.mode !== null;
    const rawMode = hasModeRow ? settings.mode.trim().toLowerCase() : "auto";
    if (rawMode === "off") {
        return null;
    }
    if (rawMode === "on") {
        return season;
    }
    if (rawMode !== "auto") {
        return null;
    }
    const hasStartsAt = settings.startsAt !== undefined && settings.startsAt !== null;
    const hasEndsAt = settings.endsAt !== undefined && settings.endsAt !== null;
    const startsAtStr = hasStartsAt ? settings.startsAt.trim() : exports.DEFAULT_CHRISTMAS_STARTS_AT;
    const endsAtStr = hasEndsAt ? settings.endsAt.trim() : exports.DEFAULT_CHRISTMAS_ENDS_AT;
    if (!startsAtStr || !endsAtStr) {
        return null;
    }
    const startMs = new Date(startsAtStr).getTime();
    const endMs = new Date(endsAtStr).getTime();
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
        return null;
    }
    const nowMs = now.getTime();
    if (nowMs >= startMs && nowMs <= endMs) {
        return season;
    }
    return null;
}
//# sourceMappingURL=season.js.map