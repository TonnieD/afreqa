export const SUPPORTED_SEASONS = ["christmas"] as const;
export type ActiveSeason = (typeof SUPPORTED_SEASONS)[number];

export type ThemeMode = "auto" | "on" | "off";

export interface ThemeSettingsInput {
  mode?: string | null;
  season?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface SeasonEnvInput {
  SEASON_OVERRIDE?: string;
  THEME_DISABLE?: string;
  VERCEL_ENV?: string;
  NODE_ENV?: string;
}

export const DEFAULT_SEASON: ActiveSeason = "christmas";
export const DEFAULT_CHRISTMAS_STARTS_AT = "2026-12-20T00:00:00+03:00";
export const DEFAULT_CHRISTMAS_ENDS_AT = "2027-01-03T23:59:59+03:00";

function normalizeSeason(raw: string | null | undefined): ActiveSeason | null {
  if (!raw) return null;
  const val = raw.trim().toLowerCase();
  if ((SUPPORTED_SEASONS as readonly string[]).includes(val)) {
    return val as ActiveSeason;
  }
  return null;
}

export function isPreviewOrDevEnv(env: SeasonEnvInput): boolean {
  if (env.VERCEL_ENV === "production") return false;
  return env.VERCEL_ENV === "preview" || env.NODE_ENV === "development";
}

export interface ThemeWriteEnvInput extends SeasonEnvInput {
  SEASONAL_THEME_ADMIN_UI?: string;
}

export function canWriteThemeSettings(
  userRole: string | undefined,
  env: ThemeWriteEnvInput,
): { ok: true } | { ok: false; status: number; error: string } {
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

export function validateThemeSettingsPatch(input: {
  mode?: unknown;
  season?: unknown;
  startsAt?: unknown;
  endsAt?: unknown;
}):
  | {
      ok: true;
      data: { mode: ThemeMode; season: string; startsAt: string; endsAt: string };
    }
  | { ok: false; error: string } {
  const mode = typeof input.mode === "string" ? input.mode.trim().toLowerCase() : "";
  if (mode !== "auto" && mode !== "on" && mode !== "off") {
    return { ok: false, error: "theme.mode must be auto, on, or off." };
  }

  const season = typeof input.season === "string" ? input.season.trim().toLowerCase() : "";
  if (!(SUPPORTED_SEASONS as readonly string[]).includes(season)) {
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
    data: { mode: mode as ThemeMode, season, startsAt, endsAt },
  };
}

/**
 * Resolves the currently active seasonal theme.
 * Missing (undefined/null) settings fall back to code defaults.
 * Present-but-malformed settings fail closed (return null).
 * THEME_DISABLE=true forces the season off in every environment.
 * SEASON_OVERRIDE is honoured ONLY in Vercel Preview or local development.
 */
export function getActiveSeason(
  now: Date,
  settings: ThemeSettingsInput = {},
  env: SeasonEnvInput = {},
): ActiveSeason | null {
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
  const season = hasSeasonRow ? normalizeSeason(settings.season) : DEFAULT_SEASON;
  if (!season) {
    return null;
  }

  const hasModeRow = settings.mode !== undefined && settings.mode !== null;
  const rawMode = hasModeRow ? settings.mode!.trim().toLowerCase() : "auto";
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
  const startsAtStr = hasStartsAt ? settings.startsAt!.trim() : DEFAULT_CHRISTMAS_STARTS_AT;
  const endsAtStr = hasEndsAt ? settings.endsAt!.trim() : DEFAULT_CHRISTMAS_ENDS_AT;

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
