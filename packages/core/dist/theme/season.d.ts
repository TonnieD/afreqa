export declare const SUPPORTED_SEASONS: readonly ["christmas"];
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
export declare const DEFAULT_SEASON: ActiveSeason;
export declare const DEFAULT_CHRISTMAS_STARTS_AT = "2026-12-20T00:00:00+03:00";
export declare const DEFAULT_CHRISTMAS_ENDS_AT = "2027-01-03T23:59:59+03:00";
export declare function isPreviewOrDevEnv(env: SeasonEnvInput): boolean;
export interface ThemeWriteEnvInput extends SeasonEnvInput {
    SEASONAL_THEME_ADMIN_UI?: string;
}
export declare function canWriteThemeSettings(userRole: string | undefined, env: ThemeWriteEnvInput): {
    ok: true;
} | {
    ok: false;
    status: number;
    error: string;
};
export declare function validateThemeSettingsPatch(input: {
    mode?: unknown;
    season?: unknown;
    startsAt?: unknown;
    endsAt?: unknown;
}): {
    ok: true;
    data: {
        mode: ThemeMode;
        season: string;
        startsAt: string;
        endsAt: string;
    };
} | {
    ok: false;
    error: string;
};
/**
 * Resolves the currently active seasonal theme.
 * Missing (undefined/null) settings fall back to code defaults.
 * Present-but-malformed settings fail closed (return null).
 * THEME_DISABLE=true forces the season off in every environment.
 * SEASON_OVERRIDE is honoured ONLY in Vercel Preview or local development.
 */
export declare function getActiveSeason(now: Date, settings?: ThemeSettingsInput, env?: SeasonEnvInput): ActiveSeason | null;
//# sourceMappingURL=season.d.ts.map