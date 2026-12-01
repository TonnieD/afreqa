export declare const NAIROBI_TIMEZONE = "Africa/Nairobi";
export declare const NAIROBI_OFFSET_MS: number;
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
    ticketPhases?: Array<{
        status: string;
    }>;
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
export declare function getEventEndTime(event: EventTimingInput): Date;
export type EventTimingState = "UPCOMING" | "LIVE" | "PAST";
export declare function getEventTimingState(event: EventTimingInput, now?: Date): EventTimingState;
/**
 * Selects the homepage hero event:
 * - Only PUBLISHED events whose end time is still in the future (upcoming or live).
 * - If any current published event has isFeatured=true, picks the earliest featured one.
 * - Otherwise picks the earliest current published event by start date.
 * - Returns null when none exist (caller renders brand hero fallback).
 */
export declare function selectHeroEvent<T extends EventSelectionInput>(events: T[], now?: Date): T | null;
/**
 * Selects Past Chronicles: PUBLISHED events whose end time has passed, newest first.
 * ARCHIVED and DRAFT events are excluded from public pages.
 */
export declare function selectPastChronicles<T extends EventSelectionInput>(events: T[], now?: Date, limit?: number): T[];
/**
 * Shared CTA helper: shows "Get Tickets via HustleSasa" ONLY when the event is
 * PUBLISHED, strictly before start time, has at least one ON_SALE phase, and has
 * an external HustleSasa URL (event-level or global HUSTLESASA_STORE_URL).
 */
export declare function getTicketCta(event: TicketCtaInput | null | undefined, now?: Date, globalStoreUrl?: string): TicketCtaResult;
/**
 * Formats a UTC Date into "YYYY-MM-DDTHH:mm" in Africa/Nairobi for datetime-local inputs.
 */
export declare function formatNairobiDateTimeInput(date: Date | string): string;
/**
 * Parses a "YYYY-MM-DDTHH:mm" (or "YYYY-MM-DD") string as Africa/Nairobi (+03:00) into a UTC Date.
 */
export declare function parseNairobiDateTimeInput(value: string): Date;
export declare function formatNairobiDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string;
export declare function isValidHttpsUrl(url: string | null | undefined): boolean;
export declare function stripControlChars(input: string): string;
export declare function isAdminNameUnset(name: string | null | undefined): boolean;
export declare function getAdminDisplayName(name: string | null | undefined, email: string | null | undefined): string;
export declare function sanitizeDisplayName(input: string): {
    ok: true;
    value: string;
} | {
    ok: false;
    error: string;
};
export declare function extractGoogleDriveFolderId(rawUrl: string | null | undefined): string | null;
export declare function buildGoogleDriveEmbedUrl(folderId: string): string;
export declare function buildGoogleDriveFolderUrl(folderId: string): string;
export declare const DEFAULT_MAX_PAST_CHRONICLES = 3;
export declare const MIN_MAX_PAST_CHRONICLES = 0;
export declare const MAX_MAX_PAST_CHRONICLES = 12;
export declare function parseMaxPastChronicles(value: string | null | undefined): number;
export declare function partitionPastChronicles<T extends EventSelectionInput>(events: T[], maxPast: number, now?: Date): {
    visiblePast: T[];
    hiddenPast: T[];
};
export interface CommunityEventTimingInput {
    startsAt: Date | string;
    endsAt?: Date | string | null;
}
export interface CommunityEventSelectionInput extends CommunityEventTimingInput {
    id: string;
    status: string;
}
export declare function validateSafeHttpsUrl(rawUrl: string): {
    ok: true;
    url: string;
} | {
    ok: false;
    error: string;
};
/**
 * Returns the 7-day "This Week" window [now, now + 7 days] in Africa/Nairobi.
 */
export declare function getNairobiThisWeekWindow(now?: Date): {
    start: Date;
    end: Date;
};
/**
 * Returns the Africa/Nairobi club-night key ("YYYY-MM-DD").
 * Hours before 06:00 EAT are attributed to the previous evening's night.
 */
export declare function getNairobiNightKey(date: Date | string): string;
export declare function getCommunityEventEndTime(item: CommunityEventTimingInput): Date;
export declare function getAfreqaNightKeys(events: EventSelectionInput[]): Set<string>;
export declare function selectThisWeekCommunityEvents<T extends CommunityEventSelectionInput>(listings: T[], options?: {
    now?: Date;
    limit?: number;
    excludeAfreqaNights?: boolean;
    publishedAfreqaEvents?: EventSelectionInput[];
}): T[];
//# sourceMappingURL=helpers.d.ts.map