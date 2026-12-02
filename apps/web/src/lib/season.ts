import { db, getActiveSeason, type ActiveSeason } from "@afreqa/core";

const THEME_KEYS = [
  "theme.mode",
  "theme.season",
  "theme.startsAt",
  "theme.endsAt",
] as const;

/**
 * Reads seasonal theme settings from PostgreSQL and resolves the active season.
 * THEME_DISABLE=true short-circuits immediately with zero database access.
 * Missing rows fall back to code defaults; DB errors fail closed (null in production).
 */
export async function getServerActiveSeason(
  now: Date = new Date(),
): Promise<ActiveSeason | null> {
  if (process.env.THEME_DISABLE === "true") {
    return null;
  }

  const env = {
    SEASON_OVERRIDE: process.env.SEASON_OVERRIDE,
    THEME_DISABLE: process.env.THEME_DISABLE,
    VERCEL_ENV: process.env.VERCEL_ENV,
    NODE_ENV: process.env.NODE_ENV,
  };

  try {
    const rows = await db.siteSetting.findMany({
      where: { key: { in: [...THEME_KEYS] } },
      select: { key: true, value: true },
    });
    const map = new Map(rows.map((r) => [r.key, r.value]));

    return getActiveSeason(
      now,
      {
        mode: map.get("theme.mode"),
        season: map.get("theme.season"),
        startsAt: map.get("theme.startsAt"),
        endsAt: map.get("theme.endsAt"),
      },
      env,
    );
  } catch {
    // DB unavailable: only preview/dev SEASON_OVERRIDE can activate; production fails closed
    if (env.VERCEL_ENV === "preview" || env.NODE_ENV === "development") {
      return getActiveSeason(now, {}, env);
    }
    return null;
  }
}
