# Seasonal Theme System (`SEASONAL_THEMES.md`)

Afreqa supports scheduled, CSS-first seasonal themes across public and `/admin` layouts with zero database schema migrations and zero bundle exposure when inactive.

---

## 1. Activation & Dates

Code defaults (active even with **zero** `theme.*` rows in `SiteSetting`):
- `theme.mode`: `"auto"` (`"auto"` | `"on"` | `"off"`)
- `theme.season`: `"christmas"`
- `theme.startsAt`: `"2026-12-20T00:00:00+03:00"` (Africa/Nairobi, EAT UTC+3)
- `theme.endsAt`: `"2027-01-03T23:59:59+03:00"` (Africa/Nairobi, EAT UTC+3)
- `theme.lastActiveSeason`: internal state used by `/api/internal/cron` (upserted only in production on the first flip)

Existing rows that are malformed (e.g. empty string or invalid date) fail closed and keep the season inactive.

### Boundary Behaviour & ISR
- Public pages use ISR (`revalidate = 300`). The first visitor right after `startsAt` or `endsAt` may briefly see the prior cached ISR page until revalidation completes.
- In production (`VERCEL_ENV === "production"`), `/api/internal/cron` compares `getActiveSeason(new Date(), ...)` with `theme.lastActiveSeason`. On a flip, it updates `theme.lastActiveSeason` and calls `revalidatePath("/", "layout")`.
- Admin console pages are dynamic (`force-dynamic`) and reflect boundary flips immediately.

---

## 2. Preview Procedure & Emergency Kill Switch

### Preview (`SEASON_OVERRIDE`)
1. Set `SEASON_OVERRIDE=christmas` **only** on the **Preview** environment in Vercel Project Settings (never on Production; production ignores `SEASON_OVERRIDE` even if set).
2. Leave `SEASONAL_THEME_ADMIN_UI` **unset** on Preview deployments.
3. Preview deployments share the review database, so `theme.*` writes in `/api/admin/settings` and `theme.lastActiveSeason` writes in `/api/internal/cron` are blocked whenever `VERCEL_ENV === "preview"` or `NODE_ENV === "development"`.

### Emergency Switch (`THEME_DISABLE=true`)
- Setting `THEME_DISABLE=true` forces the seasonal theme **off** in every environment (including Preview, `SEASON_OVERRIDE=christmas`, and `theme.mode="on"`) with zero database access.

---

## 3. Admin UI Gate

- The **Seasonal Theme** tab in `/admin/settings` and `PATCH /api/admin/settings` `theme.*` updates are gated on **both**:
  - `SEASONAL_THEME_ADMIN_UI === "true"`
  - Authenticated `SUPER_ADMIN` user in production (`VERCEL_ENV === "production"`)

---

## 4. Secrecy & CSP Requirements

- When inactive, `RootLayout` omits `data-season` on `<html>`, `<SeasonalStyles>` returns `null`, and `<HeroHeadline>` renders plain text. No seasonal CSS, JS, SVG, or class names are served.
- Run `node scripts/verify-season-inactive.mjs` after a build to verify zero seasonal tokens exist in `.next/static/**` and prerendered HTML.
- **CSP**: If CSP is enforced later, CSS `data:image/svg+xml` backgrounds require `img-src data:`, and the injected `<style id="afq-seasonal-css">` requires `style-src 'unsafe-inline'` (both already present in `apps/web/next.config.ts`).

---

## 5. Adding the Next Theme

1. Add the new season identifier to `SUPPORTED_SEASONS` in `packages/core/src/theme/season.ts`.
2. Add a corresponding CSS block in `apps/web/src/components/seasonal/SeasonalStyles.tsx` scoped to `[data-season="<season>"]`.
3. Update `theme.season`, `theme.startsAt`, and `theme.endsAt` in `SiteSetting` (or via `seed:operational` / `SUPER_ADMIN` settings when `SEASONAL_THEME_ADMIN_UI=true`).
4. Run `node scripts/verify-season-inactive.mjs` on an inactive build and `pnpm test:unit`.
