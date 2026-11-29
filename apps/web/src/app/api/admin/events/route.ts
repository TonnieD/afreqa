import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/csrf";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import {
  db,
  extractGoogleDriveFolderId,
  getEventEndTime,
  hasPermission,
  recordAuditLog,
} from "@afreqa/core";

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user.role, "events:read")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const events = await db.event.findMany({
    orderBy: { date: "desc" },
    include: {
      ticketPhases: { orderBy: { sortOrder: "asc" } },
      lineup: { include: { artist: true }, orderBy: { sortOrder: "asc" } },
      _count: { select: { clickEvents: true } },
    },
  });

  return NextResponse.json(events);
}

export async function POST(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;
  const user = await getSessionUser();
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      title,
      slug,
      tagline,
      description,
      pastSummary,
      posterUrl,
      posterBlur,
      heroImageUrl,
      isFeatured,
      photosUrl,
      lineupDroppingSoon,
      date,
      doorsOpen,
      doorsClose,
      venueName,
      venueAddress,
      googleMapsUrl,
      transportInfo,
      agePolicy,
      refundPolicy,
      externalTicketUrl,
      status,
      ticketPhases,
      lineup,
    } = body;

    if (!title || !slug || !date || !venueName) {
      return NextResponse.json(
        { error: "Title, slug, date, and venue name are required." },
        { status: 400 }
      );
    }

    if (photosUrl && String(photosUrl).trim() && !extractGoogleDriveFolderId(String(photosUrl))) {
      return NextResponse.json(
        { error: "Enter a valid Google Drive folder link (https://drive.google.com/drive/folders/...)." },
        { status: 400 }
      );
    }

    const cleanedSlug = slug.toLowerCase().trim();
    const parsedDate = new Date(date);
    const resolvedStatus = (status as "DRAFT" | "PUBLISHED" | "ARCHIVED") || "PUBLISHED";
    const canBeFeatured =
      Boolean(isFeatured) &&
      resolvedStatus === "PUBLISHED" &&
      getEventEndTime({ date: parsedDate, doorsClose }).getTime() > Date.now();

    const event = await db.$transaction(async (tx) => {
      if (canBeFeatured) {
        await tx.event.updateMany({
          where: { isFeatured: true },
          data: { isFeatured: false },
        });
      }

      return tx.event.create({
        data: {
          title,
          slug: cleanedSlug,
          tagline: tagline || null,
          description: description || "",
          pastSummary: pastSummary || null,
          posterUrl: posterUrl || null,
          posterBlur: posterBlur || null,
          heroImageUrl: heroImageUrl || null,
          isFeatured: canBeFeatured,
          photosUrl: photosUrl?.trim() || null,
          lineupDroppingSoon: Boolean(lineupDroppingSoon),
          date: parsedDate,
          doorsOpen: doorsOpen || null,
          doorsClose: doorsClose || null,
          venueName,
          venueAddress: venueAddress || null,
          googleMapsUrl: googleMapsUrl || null,
          transportInfo: transportInfo || null,
          agePolicy: agePolicy || "Strictly 18+ with valid government ID",
          refundPolicy: refundPolicy || null,
          externalTicketUrl: externalTicketUrl || null,
          status: resolvedStatus,
          ticketPhases: Array.isArray(ticketPhases) && ticketPhases.length > 0
            ? {
                create: ticketPhases.map((tp: { name: string; description?: string | null; priceKes?: number | string | null; status?: string; externalUrl?: string | null }, idx: number) => ({
                  name: tp.name,
                  description: tp.description?.trim() || null,
                  priceKes: tp.priceKes !== undefined && tp.priceKes !== null && tp.priceKes !== "" ? Number(tp.priceKes) : null,
                  status: (tp.status as "UPCOMING" | "ON_SALE" | "SOLD_OUT") || "UPCOMING",
                  externalUrl: tp.externalUrl || null,
                  sortOrder: idx,
                })),
              }
            : undefined,
        lineup: Array.isArray(lineup) && lineup.length > 0
          ? {
              create: lineup
                .filter((slot: { artistId?: string }) => Boolean(slot.artistId))
                .map(
                  (
                    slot: {
                      artistId: string;
                      stageName?: string | null;
                      setStartTime?: string | null;
                      setEndTime?: string | null;
                      sortOrder?: number;
                    },
                    idx: number
                  ) => ({
                    artistId: slot.artistId,
                    stageName: slot.stageName || "Main Stage",
                    setStartTime: slot.setStartTime || null,
                    setEndTime: slot.setEndTime || null,
                    sortOrder: typeof slot.sortOrder === "number" ? slot.sortOrder : idx,
                  })
                ),
            }
          : undefined,
      },
      include: {
        ticketPhases: true,
        lineup: { include: { artist: true } },
      },
      });
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "EVENT_CREATE",
      resource: "Event",
      resourceId: event.id,
      payload: { title: event.title, slug: event.slug, status: event.status },
    });

    // Invalidate client-side page caches immediately
    try {
      revalidatePath("/");
      revalidatePath("/events");
      revalidatePath(`/events/${event.slug}`);
      revalidatePath("/gallery");
      revalidatePath("/sitemap.xml");
    } catch {
      // safe fallback in dev/test
    }

    return NextResponse.json(event, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to create event";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

