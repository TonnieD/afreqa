import {
  parseAnyTrackSourceUrl,
  parseNairobiDateTimeInput,
  stripControlChars,
} from "@afreqa/core";

function cleanField(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return stripControlChars(raw).replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function validateTrackPayload(body: Record<string, unknown>) {
  const rawSourceUrl = typeof body.sourceUrl === "string" ? body.sourceUrl : "";
  const parsedSource = parseAnyTrackSourceUrl(rawSourceUrl);
  if (!parsedSource.ok) {
    return { ok: false as const, error: parsedSource.error };
  }

  const title = cleanField(body.title, 120) || "Track of the Week";
  const artist = cleanField(body.artist, 120) || "";

  const note = cleanField(body.note, 280) || null;
  if (typeof body.note === "string" && stripControlChars(body.note).trim().length > 280) {
    return { ok: false as const, error: "Short note must be 280 characters or fewer." };
  }

  const coverUrl =
    typeof body.coverUrl === "string" && body.coverUrl.trim()
      ? stripControlChars(body.coverUrl).trim()
      : null;

  const startsAtRaw = typeof body.startsAt === "string" ? body.startsAt.trim() : "";
  const startsAt = startsAtRaw ? parseNairobiDateTimeInput(startsAtRaw) : new Date();
  if (Number.isNaN(startsAt.getTime())) {
    return { ok: false as const, error: "Invalid start date/time." };
  }

  const rawStatus =
    typeof body.status === "string" ? body.status.trim().toUpperCase() : "PUBLISHED";
  if (rawStatus !== "DRAFT" && rawStatus !== "PUBLISHED") {
    return { ok: false as const, error: "Status must be DRAFT or PUBLISHED." };
  }

  return {
    ok: true as const,
    data: {
      title,
      artist,
      provider: parsedSource.value.provider,
      sourceUrl: parsedSource.value.canonicalUrl,
      embedId: parsedSource.value.embedId,
      note,
      coverUrl,
      startsAt,
      status: rawStatus as "DRAFT" | "PUBLISHED",
    },
  };
}
