export const NAIROBI_TIMEZONE = "Africa/Nairobi";
export const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;

export interface EventTimingInput {
  date: Date | string;
  doorsClose?: string | null;
}

export interface EventSelectionInput extends EventTimingInput {
  id: string;
  slug: string;
  status: string;
  isFeatured?: boolean;
}

export interface TicketCtaInput extends EventTimingInput {
  slug: string;
  status: string;
  externalTicketUrl?: string | null;
  ticketPhases?: Array<{ status: string }>;
}

export interface TicketCtaResult {
  show: boolean;
  href: string;
  label: string;
}

/**
 * Computes an event's end timestamp in UTC using Africa/Nairobi (UTC+3, no DST).
 * If doorsClose ("HH:MM") is earlier than or equal to the Nairobi start time,
 * it rolls forward to the next calendar day. Defaults to start + 8 hours.
 */
export function getEventEndTime(event: EventTimingInput): Date {
  const start = new Date(event.date);
  if (Number.isNaN(start.getTime())) {
    return new Date(0);
  }

  const closeStr = (event.doorsClose || "").trim();
  const match = closeStr.match(/^(\d{1,2}):(\d{2})$/);
  if (match) {
    const closeHour = Number.parseInt(match[1]!, 10);
    const closeMinute = Number.parseInt(match[2]!, 10);
    if (closeHour >= 0 && closeHour <= 23 && closeMinute >= 0 && closeMinute <= 59) {
      const nairobiStart = new Date(start.getTime() + NAIROBI_OFFSET_MS);
      let endMs =
        Date.UTC(
          nairobiStart.getUTCFullYear(),
          nairobiStart.getUTCMonth(),
          nairobiStart.getUTCDate(),
          closeHour,
          closeMinute,
          0,
          0,
        ) - NAIROBI_OFFSET_MS;

      if (endMs <= start.getTime()) {
        endMs += 24 * 60 * 60 * 1000;
      }
      return new Date(endMs);
    }
  }

  return new Date(start.getTime() + 8 * 60 * 60 * 1000);
}

export type EventTimingState = "UPCOMING" | "LIVE" | "PAST";

export function getEventTimingState(
  event: EventTimingInput,
  now: Date = new Date(),
): EventTimingState {
  const startMs = new Date(event.date).getTime();
  const endMs = getEventEndTime(event).getTime();
  const nowMs = now.getTime();

  if (nowMs < startMs) return "UPCOMING";
  if (nowMs <= endMs) return "LIVE";
  return "PAST";
}

/**
 * Selects the homepage hero event:
 * - Only PUBLISHED events whose end time is still in the future (upcoming or live).
 * - If any current published event has isFeatured=true, picks the earliest featured one.
 * - Otherwise picks the earliest current published event by start date.
 * - Returns null when none exist (caller renders brand hero fallback).
 */
export function selectHeroEvent<T extends EventSelectionInput>(
  events: T[],
  now: Date = new Date(),
): T | null {
  const nowMs = now.getTime();
  const current = events
    .filter((e) => e.status === "PUBLISHED" && getEventEndTime(e).getTime() > nowMs)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (current.length === 0) return null;
  const featured = current.find((e) => e.isFeatured);
  return featured ?? current[0]!;
}

/**
 * Selects Past Chronicles: PUBLISHED events whose end time has passed, newest first.
 * ARCHIVED and DRAFT events are excluded from public pages.
 */
export function selectPastChronicles<T extends EventSelectionInput>(
  events: T[],
  now: Date = new Date(),
  limit?: number,
): T[] {
  const nowMs = now.getTime();
  const past = events
    .filter((e) => e.status === "PUBLISHED" && getEventEndTime(e).getTime() <= nowMs)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return typeof limit === "number" ? past.slice(0, limit) : past;
}

/**
 * Shared CTA helper: shows "Get Tickets via HustleSasa" ONLY when the event is
 * PUBLISHED, strictly before start time, has at least one ON_SALE phase, and has
 * an external HustleSasa URL (event-level or global HUSTLESASA_STORE_URL).
 */
export function getTicketCta(
  event: TicketCtaInput | null | undefined,
  now: Date = new Date(),
  globalStoreUrl: string = process.env.HUSTLESASA_STORE_URL ||
    "https://afreqamusicfestival.hustlesasa.shop/",
): TicketCtaResult {
  if (!event || event.status !== "PUBLISHED") {
    return { show: false, href: "/#subscribe", label: "Join the List" };
  }

  const startMs = new Date(event.date).getTime();
  if (Number.isNaN(startMs) || now.getTime() >= startMs) {
    return { show: false, href: "/#subscribe", label: "Join the List" };
  }

  const hasActivePhase =
    Array.isArray(event.ticketPhases) &&
    event.ticketPhases.some((tp) => tp.status === "ON_SALE");
  if (!hasActivePhase) {
    return { show: false, href: "/#subscribe", label: "Join the List" };
  }

  const targetUrl = (event.externalTicketUrl || globalStoreUrl || "").trim();
  if (!targetUrl) {
    return { show: false, href: "/#subscribe", label: "Join the List" };
  }

  return {
    show: true,
    href: `/go/tickets/${event.slug}`,
    label: "Get Tickets via HustleSasa",
  };
}

/**
 * Formats a UTC Date into "YYYY-MM-DDTHH:mm" in Africa/Nairobi for datetime-local inputs.
 */
export function formatNairobiDateTimeInput(date: Date | string): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const nairobi = new Date(d.getTime() + NAIROBI_OFFSET_MS);
  const yyyy = nairobi.getUTCFullYear();
  const mm = String(nairobi.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(nairobi.getUTCDate()).padStart(2, "0");
  const hh = String(nairobi.getUTCHours()).padStart(2, "0");
  const min = String(nairobi.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

/**
 * Parses a "YYYY-MM-DDTHH:mm" (or "YYYY-MM-DD") string as Africa/Nairobi (+03:00) into a UTC Date.
 */
export function parseNairobiDateTimeInput(value: string): Date {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T18:00:00+03:00`);
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}:00+03:00`);
  }
  return new Date(trimmed);
}

export function formatNairobiDate(
  date: Date | string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  },
): string {
  return new Date(date).toLocaleDateString("en-KE", {
    ...options,
    timeZone: NAIROBI_TIMEZONE,
  });
}

export function isValidHttpsUrl(url: string | null | undefined): boolean {
  if (!url || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Admin Display Name Helpers
// ---------------------------------------------------------------------------

const UNSET_ADMIN_NAMES = new Set(["afreqa administrator", "afreqa admin"]);

export function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u001F\u007F]/g, "");
}

export function isAdminNameUnset(name: string | null | undefined): boolean {
  if (!name) return true;
  const cleaned = stripControlChars(name).trim();
  if (!cleaned) return true;
  return UNSET_ADMIN_NAMES.has(cleaned.toLowerCase());
}

export function getAdminDisplayName(
  name: string | null | undefined,
  email: string | null | undefined,
): string {
  if (!isAdminNameUnset(name)) {
    return stripControlChars(name!).trim();
  }
  const emailTrimmed = (email || "").trim();
  const atIndex = emailTrimmed.indexOf("@");
  if (atIndex > 0) {
    return emailTrimmed.slice(0, atIndex);
  }
  return emailTrimmed || "Admin";
}

export function sanitizeDisplayName(
  input: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const cleaned = stripControlChars(input).replace(/\s+/g, " ").trim();
  if (cleaned.length < 1) {
    return { ok: false, error: "Display name cannot be empty." };
  }
  if (cleaned.length > 80) {
    return { ok: false, error: "Display name must be 80 characters or fewer." };
  }
  if (UNSET_ADMIN_NAMES.has(cleaned.toLowerCase())) {
    return { ok: false, error: "Please choose a personal display name." };
  }
  return { ok: true, value: cleaned };
}

// ---------------------------------------------------------------------------
// Google Drive Folder Embed Helpers
// ---------------------------------------------------------------------------

const DRIVE_FOLDER_ID_REGEX = /^[a-zA-Z0-9_-]{10,128}$/;

export function extractGoogleDriveFolderId(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    return null;
  }

  if (parsed.hostname !== "drive.google.com") {
    return null;
  }

  // Matches:
  // - /drive/folders/<ID>
  // - /drive/u/0/folders/<ID>
  // - /drive/mobile/folders/<ID>
  const pathMatch = parsed.pathname.match(
    /^\/drive\/(?:u\/\d+\/|mobile\/)?folders\/([a-zA-Z0-9_-]{10,128})(?:\/.*)?$/,
  );
  if (pathMatch && pathMatch[1] && DRIVE_FOLDER_ID_REGEX.test(pathMatch[1])) {
    return pathMatch[1];
  }

  // Matches: /open?id=<ID> or /embeddedfolderview?id=<ID>
  if (parsed.pathname === "/open" || parsed.pathname === "/embeddedfolderview") {
    const idParam = parsed.searchParams.get("id");
    if (idParam && DRIVE_FOLDER_ID_REGEX.test(idParam)) {
      return idParam;
    }
  }

  return null;
}

export function buildGoogleDriveEmbedUrl(folderId: string): string {
  if (!DRIVE_FOLDER_ID_REGEX.test(folderId)) {
    throw new Error("Invalid Google Drive folder ID");
  }
  return `https://drive.google.com/embeddedfolderview?id=${folderId}#grid`;
}

export function buildGoogleDriveFolderUrl(folderId: string): string {
  if (!DRIVE_FOLDER_ID_REGEX.test(folderId)) {
    throw new Error("Invalid Google Drive folder ID");
  }
  return `https://drive.google.com/drive/folders/${folderId}`;
}

// ---------------------------------------------------------------------------
// Past Chronicles Cap Helpers
// ---------------------------------------------------------------------------

export const DEFAULT_MAX_PAST_CHRONICLES = 3;
export const MIN_MAX_PAST_CHRONICLES = 0;
export const MAX_MAX_PAST_CHRONICLES = 12;

export function parseMaxPastChronicles(value: string | null | undefined): number {
  if (value === null || value === undefined || value.trim() === "") {
    return DEFAULT_MAX_PAST_CHRONICLES;
  }
  const parsed = Number.parseInt(value.trim(), 10);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_MAX_PAST_CHRONICLES;
  }
  return Math.min(MAX_MAX_PAST_CHRONICLES, Math.max(MIN_MAX_PAST_CHRONICLES, parsed));
}

export function partitionPastChronicles<T extends EventSelectionInput>(
  events: T[],
  maxPast: number,
  now: Date = new Date(),
): { visiblePast: T[]; hiddenPast: T[] } {
  const clamped = Math.min(
    MAX_MAX_PAST_CHRONICLES,
    Math.max(MIN_MAX_PAST_CHRONICLES, Math.floor(maxPast)),
  );
  const allPast = selectPastChronicles(events, now);
  return {
    visiblePast: allPast.slice(0, clamped),
    hiddenPast: allPast.slice(clamped),
  };
}

// ---------------------------------------------------------------------------
// Community "EDM Events This Week" Helpers
// ---------------------------------------------------------------------------

export interface CommunityEventTimingInput {
  startsAt: Date | string;
  endsAt?: Date | string | null;
}

export interface CommunityEventSelectionInput extends CommunityEventTimingInput {
  id: string;
  status: string;
}

export function validateSafeHttpsUrl(
  rawUrl: string,
): { ok: true; url: string } | { ok: false; error: string } {
  const cleaned = stripControlChars(rawUrl).trim();
  if (!cleaned) {
    return { ok: false, error: "URL is required." };
  }
  if (cleaned.length > 500) {
    return { ok: false, error: "URL must be 500 characters or fewer." };
  }
  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return { ok: false, error: "Enter a valid https:// URL." };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Only https:// URLs are allowed." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "URLs cannot contain embedded credentials." };
  }
  return { ok: true, url: parsed.toString() };
}

/**
 * Returns the 7-day "This Week" window [now, now + 7 days] in Africa/Nairobi.
 */
export function getNairobiThisWeekWindow(now: Date = new Date()): { start: Date; end: Date } {
  return {
    start: new Date(now.getTime()),
    end: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
  };
}

/**
 * Returns the Africa/Nairobi club-night key ("YYYY-MM-DD").
 * Hours before 06:00 EAT are attributed to the previous evening's night.
 */
export function getNairobiNightKey(date: Date | string): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const nairobiMs = d.getTime() + NAIROBI_OFFSET_MS;
  const shifted = new Date(nairobiMs - 6 * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getCommunityEventEndTime(item: CommunityEventTimingInput): Date {
  if (item.endsAt) {
    const end = new Date(item.endsAt);
    if (!Number.isNaN(end.getTime())) {
      return end;
    }
  }
  const start = new Date(item.startsAt);
  if (Number.isNaN(start.getTime())) {
    return new Date(0);
  }
  return new Date(start.getTime() + 8 * 60 * 60 * 1000);
}

export function getAfreqaNightKeys(events: EventSelectionInput[]): Set<string> {
  const nights = new Set<string>();
  for (const e of events) {
    if (e.status !== "PUBLISHED") continue;
    const key = getNairobiNightKey(e.date);
    if (key) nights.add(key);
  }
  return nights;
}

export function selectThisWeekCommunityEvents<T extends CommunityEventSelectionInput>(
  listings: T[],
  options: {
    now?: Date;
    limit?: number;
    excludeAfreqaNights?: boolean;
    publishedAfreqaEvents?: EventSelectionInput[];
  } = {},
): T[] {
  const now = options.now ?? new Date();
  const window = getNairobiThisWeekWindow(now);
  const winStartMs = window.start.getTime();
  const winEndMs = window.end.getTime();
  const nowMs = now.getTime();
  const excludeAfreqaNights = options.excludeAfreqaNights ?? true;
  const afreqaNights =
    excludeAfreqaNights && options.publishedAfreqaEvents
      ? getAfreqaNightKeys(options.publishedAfreqaEvents)
      : new Set<string>();

  const filtered = listings
    .filter((item) => {
      if (item.status !== "PUBLISHED") return false;
      const startMs = new Date(item.startsAt).getTime();
      if (Number.isNaN(startMs)) return false;
      if (startMs < winStartMs || startMs > winEndMs) return false;
      if (getCommunityEventEndTime(item).getTime() <= nowMs) return false;
      if (excludeAfreqaNights && afreqaNights.has(getNairobiNightKey(item.startsAt))) {
        return false;
      }
      return true;
    })
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  return typeof options.limit === "number" ? filtered.slice(0, options.limit) : filtered;
}
