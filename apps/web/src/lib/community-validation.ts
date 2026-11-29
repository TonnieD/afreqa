import {
  parseNairobiDateTimeInput,
  stripControlChars,
  validateSafeHttpsUrl,
} from "@afreqa/core";

export interface ValidatedCommunityEvent {
  title: string;
  organiser: string;
  venueName: string;
  area: string;
  startsAt: Date;
  endsAt: Date | null;
  genres: string | null;
  priceNote: string | null;
  linkUrl: string;
  status: "DRAFT" | "PUBLISHED";
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return stripControlChars(raw).replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function validateCommunityEventPayload(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedCommunityEvent } | { ok: false; error: string } {
  const title = cleanText(body.title, 120);
  if (!title) return { ok: false, error: "Title is required (max 120 chars)." };
  if (typeof body.title === "string" && stripControlChars(body.title).trim().length > 120) {
    return { ok: false, error: "Title must be 120 characters or fewer." };
  }

  const organiser = cleanText(body.organiser, 80);
  if (!organiser) return { ok: false, error: "Organiser is required (max 80 chars)." };
  if (typeof body.organiser === "string" && stripControlChars(body.organiser).trim().length > 80) {
    return { ok: false, error: "Organiser must be 80 characters or fewer." };
  }

  const venueName = cleanText(body.venueName, 120);
  if (!venueName) return { ok: false, error: "Venue name is required." };

  const area = cleanText(body.area, 80);
  if (!area) return { ok: false, error: "Area is required (e.g. Westlands, Kilimani)." };

  const startsAtRaw = typeof body.startsAt === "string" ? body.startsAt.trim() : "";
  if (!startsAtRaw) return { ok: false, error: "Start date/time is required." };
  const startsAt = parseNairobiDateTimeInput(startsAtRaw);
  if (Number.isNaN(startsAt.getTime())) {
    return { ok: false, error: "Invalid start date/time." };
  }

  let endsAt: Date | null = null;
  const endsAtRaw = typeof body.endsAt === "string" ? body.endsAt.trim() : "";
  if (endsAtRaw) {
    endsAt = parseNairobiDateTimeInput(endsAtRaw);
    if (Number.isNaN(endsAt.getTime())) {
      return { ok: false, error: "Invalid end date/time." };
    }
    if (endsAt.getTime() <= startsAt.getTime()) {
      return { ok: false, error: "End time must be after start time." };
    }
  }

  const genres = cleanText(body.genres, 120) || null;
  const priceNote = cleanText(body.priceNote, 80) || null;

  const urlCheck = validateSafeHttpsUrl(typeof body.linkUrl === "string" ? body.linkUrl : "");
  if (!urlCheck.ok) {
    return { ok: false, error: urlCheck.error };
  }

  const rawStatus = typeof body.status === "string" ? body.status.trim().toUpperCase() : "DRAFT";
  if (rawStatus !== "DRAFT" && rawStatus !== "PUBLISHED") {
    return { ok: false, error: "Status must be DRAFT or PUBLISHED." };
  }

  return {
    ok: true,
    data: {
      title,
      organiser,
      venueName,
      area,
      startsAt,
      endsAt,
      genres,
      priceNote,
      linkUrl: urlCheck.url,
      status: rawStatus,
    },
  };
}
