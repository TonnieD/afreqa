import {
  parseNairobiDateTimeInput,
  parseTrackSourceUrl,
  stripControlChars,
  type TrackProviderName,
} from "@afreqa/core";

function cleanField(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return stripControlChars(raw).replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function validateTrackPayload(body: Record<string, unknown>) {
  const title = cleanField(body.title, 120);
  if (!title) return { ok: false as const, error: "Title is required (max 120 chars)." };

  const artist = cleanField(body.artist, 120);
  if (!artist) return { ok: false as const, error: "Artist is required (max 120 chars)." };

  const rawProvider = typeof body.provider === "string" ? body.provider.trim().toUpperCase() : "";
  if (rawProvider !== "SPOTIFY" && rawProvider !== "SOUNDCLOUD" && rawProvider !== "YOUTUBE") {
    return { ok: false as const, error: "Provider must be SPOTIFY, SOUNDCLOUD, or YOUTUBE." };
  }
  const provider = rawProvider as TrackProviderName;

  const parsedSource = parseTrackSourceUrl(
    provider,
    typeof body.sourceUrl === "string" ? body.sourceUrl : "",
  );
  if (!parsedSource.ok) {
    return { ok: false as const, error: parsedSource.error };
  }

  const note = cleanField(body.note, 280) || null;
  if (typeof body.note === "string" && stripControlChars(body.note).trim().length > 280) {
    return { ok: false as const, error: "Short note must be 280 characters or fewer." };
  }

  const coverUrl =
    typeof body.coverUrl === "string" && body.coverUrl.trim()
      ? stripControlChars(body.coverUrl).trim()
      : null;

  const startsAtRaw = typeof body.startsAt === "string" ? body.startsAt.trim() : "";
  if (!startsAtRaw) return { ok: false as const, error: "Start date/time is required." };
  const startsAt = parseNairobiDateTimeInput(startsAtRaw);
  if (Number.isNaN(startsAt.getTime())) {
    return { ok: false as const, error: "Invalid start date/time." };
  }

  const rawStatus = typeof body.status === "string" ? body.status.trim().toUpperCase() : "DRAFT";
  if (rawStatus !== "DRAFT" && rawStatus !== "PUBLISHED") {
    return { ok: false as const, error: "Status must be DRAFT or PUBLISHED." };
  }

  return {
    ok: true as const,
    data: {
      title,
      artist,
      provider,
      sourceUrl: parsedSource.value.canonicalUrl,
      embedId: parsedSource.value.embedId,
      note,
      coverUrl,
      startsAt,
      status: rawStatus as "DRAFT" | "PUBLISHED",
    },
  };
}
