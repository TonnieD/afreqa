import { describe, it, expect } from "vitest";
import {
  canWriteThemeSettings,
  DEFAULT_CHRISTMAS_ENDS_AT,
  DEFAULT_CHRISTMAS_STARTS_AT,
  getActiveSeason,
  validateThemeSettingsPatch,
} from "../theme/season.js";

const defaultSettings = {
  mode: "auto",
  season: "christmas",
  startsAt: DEFAULT_CHRISTMAS_STARTS_AT,
  endsAt: DEFAULT_CHRISTMAS_ENDS_AT,
};

describe("Seasonal Theme: getActiveSeason boundaries & overrides", () => {
  it("enforces exact Africa/Nairobi (UTC+3) start and end boundaries", () => {
    expect(getActiveSeason(new Date("2026-12-19T23:59:59+03:00"), defaultSettings)).toBeNull();
    expect(getActiveSeason(new Date("2026-12-20T00:00:00+03:00"), defaultSettings)).toBe("christmas");
    expect(getActiveSeason(new Date("2027-01-03T23:59:59+03:00"), defaultSettings)).toBe("christmas");
    expect(getActiveSeason(new Date("2027-01-04T00:00:00+03:00"), defaultSettings)).toBeNull();
  });

  it("falls back to code defaults when no rows or partial rows exist, and fails closed on malformed rows", () => {
    const before = new Date("2026-12-19T23:59:59+03:00");
    const during = new Date("2026-12-25T12:00:00+03:00");

    // No rows at all ({})
    expect(getActiveSeason(before, {})).toBeNull();
    expect(getActiveSeason(during, {})).toBe("christmas");

    // Partial rows (undefined/null fields fall back to code defaults)
    expect(getActiveSeason(during, { mode: "auto", season: null, startsAt: undefined })).toBe("christmas");
    expect(getActiveSeason(before, { mode: "on" })).toBe("christmas");
    expect(getActiveSeason(during, { mode: "off" })).toBeNull();

    // Malformed rows fail closed
    expect(getActiveSeason(during, { startsAt: "" })).toBeNull();
    expect(getActiveSeason(during, { endsAt: "" })).toBeNull();
    expect(getActiveSeason(during, { season: "" })).toBeNull();
    expect(getActiveSeason(during, { mode: "invalid" })).toBeNull();
    expect(getActiveSeason(during, { startsAt: "not-a-date" })).toBeNull();
    expect(
      getActiveSeason(during, {
        startsAt: "2027-01-05T00:00:00+03:00",
        endsAt: "2027-01-01T00:00:00+03:00",
      }),
    ).toBeNull();
    expect(getActiveSeason(during, { mode: "auto", season: "unknown" })).toBeNull();
  });

  it("forces season off everywhere when THEME_DISABLE=true", () => {
    const during = new Date("2026-12-25T12:00:00+03:00");

    expect(
      getActiveSeason(during, { mode: "on", season: "christmas" }, {
        THEME_DISABLE: "true",
        SEASON_OVERRIDE: "christmas",
        VERCEL_ENV: "preview",
      }),
    ).toBeNull();

    expect(
      getActiveSeason(during, defaultSettings, {
        THEME_DISABLE: "true",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
      }),
    ).toBeNull();
  });

  it("honours SEASON_OVERRIDE only in preview/development and ignores it in production", () => {
    const before = new Date("2026-12-01T12:00:00+03:00");

    expect(
      getActiveSeason(before, defaultSettings, {
        SEASON_OVERRIDE: "christmas",
        VERCEL_ENV: "preview",
      }),
    ).toBe("christmas");

    expect(
      getActiveSeason(before, defaultSettings, {
        SEASON_OVERRIDE: "christmas",
        NODE_ENV: "development",
      }),
    ).toBe("christmas");

    expect(
      getActiveSeason(before, defaultSettings, {
        SEASON_OVERRIDE: "christmas",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
      }),
    ).toBeNull();

    expect(
      getActiveSeason(before, defaultSettings, {
        SEASON_OVERRIDE: "christmas",
        NODE_ENV: "production",
      }),
    ).toBeNull();
  });
});

describe("Seasonal Theme: Admin Gate & Preview Safety", () => {
  it("rejects theme.* writes without flag, without SUPER_ADMIN, or in preview/dev", () => {
    expect(
      canWriteThemeSettings("SUPER_ADMIN", {
        VERCEL_ENV: "production",
        SEASONAL_THEME_ADMIN_UI: "false",
      }).ok,
    ).toBe(false);

    expect(
      canWriteThemeSettings("ADMIN", {
        VERCEL_ENV: "production",
        SEASONAL_THEME_ADMIN_UI: "true",
      }).ok,
    ).toBe(false);

    expect(
      canWriteThemeSettings("SUPER_ADMIN", {
        VERCEL_ENV: "preview",
        SEASONAL_THEME_ADMIN_UI: "true",
      }).ok,
    ).toBe(false);

    expect(
      canWriteThemeSettings("SUPER_ADMIN", {
        NODE_ENV: "development",
        SEASONAL_THEME_ADMIN_UI: "true",
      }).ok,
    ).toBe(false);

    expect(
      canWriteThemeSettings("SUPER_ADMIN", {
        VERCEL_ENV: "production",
        NODE_ENV: "production",
        SEASONAL_THEME_ADMIN_UI: "true",
      }).ok,
    ).toBe(true);
  });

  it("validates theme settings patch payloads", () => {
    expect(
      validateThemeSettingsPatch({
        mode: "auto",
        season: "christmas",
        startsAt: DEFAULT_CHRISTMAS_STARTS_AT,
        endsAt: DEFAULT_CHRISTMAS_ENDS_AT,
      }).ok,
    ).toBe(true);

    expect(
      validateThemeSettingsPatch({
        mode: "invalid",
        season: "christmas",
        startsAt: DEFAULT_CHRISTMAS_STARTS_AT,
        endsAt: DEFAULT_CHRISTMAS_ENDS_AT,
      }).ok,
    ).toBe(false);
  });
});
