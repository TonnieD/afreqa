"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const season_js_1 = require("../theme/season.js");
const defaultSettings = {
    mode: "auto",
    season: "christmas",
    startsAt: season_js_1.DEFAULT_CHRISTMAS_STARTS_AT,
    endsAt: season_js_1.DEFAULT_CHRISTMAS_ENDS_AT,
};
(0, vitest_1.describe)("Seasonal Theme: getActiveSeason boundaries & overrides", () => {
    (0, vitest_1.it)("enforces exact Africa/Nairobi (UTC+3) start and end boundaries", () => {
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(new Date("2026-12-19T23:59:59+03:00"), defaultSettings)).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(new Date("2026-12-20T00:00:00+03:00"), defaultSettings)).toBe("christmas");
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(new Date("2027-01-03T23:59:59+03:00"), defaultSettings)).toBe("christmas");
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(new Date("2027-01-04T00:00:00+03:00"), defaultSettings)).toBeNull();
    });
    (0, vitest_1.it)("falls back to code defaults when no rows or partial rows exist, and fails closed on malformed rows", () => {
        const before = new Date("2026-12-19T23:59:59+03:00");
        const during = new Date("2026-12-25T12:00:00+03:00");
        // No rows at all ({})
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(before, {})).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, {})).toBe("christmas");
        // Partial rows (undefined/null fields fall back to code defaults)
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { mode: "auto", season: null, startsAt: undefined })).toBe("christmas");
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(before, { mode: "on" })).toBe("christmas");
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { mode: "off" })).toBeNull();
        // Malformed rows fail closed
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { startsAt: "" })).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { endsAt: "" })).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { season: "" })).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { mode: "invalid" })).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { startsAt: "not-a-date" })).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, {
            startsAt: "2027-01-05T00:00:00+03:00",
            endsAt: "2027-01-01T00:00:00+03:00",
        })).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { mode: "auto", season: "unknown" })).toBeNull();
    });
    (0, vitest_1.it)("forces season off everywhere when THEME_DISABLE=true", () => {
        const during = new Date("2026-12-25T12:00:00+03:00");
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, { mode: "on", season: "christmas" }, {
            THEME_DISABLE: "true",
            SEASON_OVERRIDE: "christmas",
            VERCEL_ENV: "preview",
        })).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(during, defaultSettings, {
            THEME_DISABLE: "true",
            VERCEL_ENV: "production",
            NODE_ENV: "production",
        })).toBeNull();
    });
    (0, vitest_1.it)("honours SEASON_OVERRIDE only in preview/development and ignores it in production", () => {
        const before = new Date("2026-12-01T12:00:00+03:00");
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(before, defaultSettings, {
            SEASON_OVERRIDE: "christmas",
            VERCEL_ENV: "preview",
        })).toBe("christmas");
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(before, defaultSettings, {
            SEASON_OVERRIDE: "christmas",
            NODE_ENV: "development",
        })).toBe("christmas");
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(before, defaultSettings, {
            SEASON_OVERRIDE: "christmas",
            VERCEL_ENV: "production",
            NODE_ENV: "production",
        })).toBeNull();
        (0, vitest_1.expect)((0, season_js_1.getActiveSeason)(before, defaultSettings, {
            SEASON_OVERRIDE: "christmas",
            NODE_ENV: "production",
        })).toBeNull();
    });
});
(0, vitest_1.describe)("Seasonal Theme: Admin Gate & Preview Safety", () => {
    (0, vitest_1.it)("rejects theme.* writes without flag, without SUPER_ADMIN, or in preview/dev", () => {
        (0, vitest_1.expect)((0, season_js_1.canWriteThemeSettings)("SUPER_ADMIN", {
            VERCEL_ENV: "production",
            SEASONAL_THEME_ADMIN_UI: "false",
        }).ok).toBe(false);
        (0, vitest_1.expect)((0, season_js_1.canWriteThemeSettings)("ADMIN", {
            VERCEL_ENV: "production",
            SEASONAL_THEME_ADMIN_UI: "true",
        }).ok).toBe(false);
        (0, vitest_1.expect)((0, season_js_1.canWriteThemeSettings)("SUPER_ADMIN", {
            VERCEL_ENV: "preview",
            SEASONAL_THEME_ADMIN_UI: "true",
        }).ok).toBe(false);
        (0, vitest_1.expect)((0, season_js_1.canWriteThemeSettings)("SUPER_ADMIN", {
            NODE_ENV: "development",
            SEASONAL_THEME_ADMIN_UI: "true",
        }).ok).toBe(false);
        (0, vitest_1.expect)((0, season_js_1.canWriteThemeSettings)("SUPER_ADMIN", {
            VERCEL_ENV: "production",
            NODE_ENV: "production",
            SEASONAL_THEME_ADMIN_UI: "true",
        }).ok).toBe(true);
    });
    (0, vitest_1.it)("validates theme settings patch payloads", () => {
        (0, vitest_1.expect)((0, season_js_1.validateThemeSettingsPatch)({
            mode: "auto",
            season: "christmas",
            startsAt: season_js_1.DEFAULT_CHRISTMAS_STARTS_AT,
            endsAt: season_js_1.DEFAULT_CHRISTMAS_ENDS_AT,
        }).ok).toBe(true);
        (0, vitest_1.expect)((0, season_js_1.validateThemeSettingsPatch)({
            mode: "invalid",
            season: "christmas",
            startsAt: season_js_1.DEFAULT_CHRISTMAS_STARTS_AT,
            endsAt: season_js_1.DEFAULT_CHRISTMAS_ENDS_AT,
        }).ok).toBe(false);
    });
});
//# sourceMappingURL=season.test.js.map