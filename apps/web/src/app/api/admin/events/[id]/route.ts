import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/csrf";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import {
  db,
  extractGoogleDriveFolderId,
  getEventEndTime,
  getEventTimingState,
  hasPermission,
  recordAuditLog,
} from "@afreqa/core";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user.role, "events:read")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const event = await db.event.findUnique({
    where: { id },
    include: {
      ticketPhases: { orderBy: { sortOrder: "asc" } },
      lineup: { include: { artist: true }, orderBy: { sortOrder: "asc" } },
    },
  });

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  return NextResponse.json(event);
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;
  const user = await getSessionUser();
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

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

    if (photosUrl && String(photosUrl).trim() && !extractGoogleDriveFolderId(String(photosUrl))) {
      return NextResponse.json(
        { error: "Enter a valid Google Drive folder link (https://drive.google.com/drive/folders/...)." },
        { status: 400 }
      );
    }

    const existing = await db.event.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const effectiveDate = date ? new Date(date) : existing.date;
    const effectiveDoorsClose = doorsClose !== undefined ? doorsClose : existing.doorsClose;
    const effectiveStatus = (status as "DRAFT" | "PUBLISHED" | "ARCHIVED") || existing.status;
    const canBeFeatured =
      Boolean(isFeatured) &&
      effectiveStatus === "PUBLISHED" &&
      getEventEndTime({ date: effectiveDate, doorsClose: effectiveDoorsClose }).getTime() > Date.now();

    const updated = await db.$transaction(async (tx) => {
      if (canBeFeatured) {
        await tx.event.updateMany({
          where: { isFeatured: true, id: { not: id } },
          data: { isFeatured: false },
        });
      }

      return tx.event.update({
        where: { id },
        data: {
          title,
          slug: slug ? slug.toLowerCase().trim() : undefined,
          tagline: tagline !== undefined ? tagline || null : undefined,
          description,
          pastSummary: pastSummary !== undefined ? pastSummary || null : undefined,
          posterUrl: posterUrl !== undefined ? posterUrl || null : undefined,
          posterBlur,
          heroImageUrl: heroImageUrl !== undefined ? heroImageUrl || null : undefined,
          isFeatured: isFeatured !== undefined ? canBeFeatured : undefined,
          photosUrl: photosUrl !== undefined ? photosUrl?.trim() || null : undefined,
          lineupDroppingSoon:
            lineupDroppingSoon !== undefined ? Boolean(lineupDroppingSoon) : undefined,
          date: date ? new Date(date) : undefined,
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
        },
      });
    });

    // Update ticket phases if supplied
    if (Array.isArray(ticketPhases)) {
      // Delete existing and re-create to keep in sync
      await db.ticketPhase.deleteMany({ where: { eventId: id } });
      if (ticketPhases.length > 0) {
        await db.ticketPhase.createMany({
          data: ticketPhases.map((tp: { name: string; description?: string | null; priceKes?: number | string | null; status?: string; externalUrl?: string | null }, idx: number) => ({
            eventId: id,
            name: tp.name,
            description: tp.description?.trim() || null,
            priceKes: tp.priceKes !== undefined && tp.priceKes !== null && tp.priceKes !== "" ? Number(tp.priceKes) : null,
            status: (tp.status as "UPCOMING" | "ON_SALE" | "SOLD_OUT") || "UPCOMING",
            externalUrl: tp.externalUrl || null,
            sortOrder: idx,
          })),
        });
      }
    }

    // Update festival lineup if supplied
    if (Array.isArray(lineup)) {
      await db.eventArtist.deleteMany({ where: { eventId: id } });
      const validSlots = lineup.filter(
        (slot: { artistId?: string }) => Boolean(slot.artistId)
      );
      const seenArtists = new Set<string>();
      const uniqueSlots = validSlots.filter((slot: { artistId: string }) => {
        if (seenArtists.has(slot.artistId)) return false;
        seenArtists.add(slot.artistId);
        return true;
      });

      if (uniqueSlots.length > 0) {
        await db.eventArtist.createMany({
          data: uniqueSlots.map(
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
              eventId: id,
              artistId: slot.artistId,
              stageName: slot.stageName || "Main Stage",
              setStartTime: slot.setStartTime || null,
              setEndTime: slot.setEndTime || null,
              sortOrder: typeof slot.sortOrder === "number" ? slot.sortOrder : idx,
            })
          ),
        });
      }
    }

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "EVENT_UPDATE",
      resource: "Event",
      resourceId: id,
      payload: { title: updated.title, status: updated.status },
    });

    try {
      revalidatePath("/");
      revalidatePath("/events");
      revalidatePath("/gallery");
      revalidatePath("/sitemap.xml");
      if (updated.slug) {
        revalidatePath(`/events/${updated.slug}`);
      }
      if (existing.slug && existing.slug !== updated.slug) {
        revalidatePath(`/events/${existing.slug}`);
      }
    } catch {
      // safe fallback
    }

    return NextResponse.json(updated);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update event";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;
  const user = await getSessionUser(req);
  if (!user || (user.role !== "SUPER_ADMIN" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden: SUPER_ADMIN or ADMIN role required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const existing = await db.event.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const timing = getEventTimingState(existing);
    if (existing.status !== "DRAFT" && timing !== "PAST") {
      return NextResponse.json(
        { error: "Cannot delete an upcoming or live event. Unpublish it to DRAFT first." },
        { status: 400 },
      );
    }

    const body = (await req.json().catch(() => ({}))) as { confirmTitle?: string };
    if (body.confirmTitle !== existing.title) {
      return NextResponse.json(
        { error: "Confirmation title does not match the event title." },
        { status: 400 },
      );
    }

    const counts = await db.$transaction(async (tx) => {
      const [ticketPhases, eventArtists, albums, mediaAssets, clickEvents] = await Promise.all([
        tx.ticketPhase.count({ where: { eventId: id } }),
        tx.eventArtist.count({ where: { eventId: id } }),
        tx.album.count({ where: { eventId: id } }),
        tx.mediaAsset.count({ where: { eventId: id } }),
        tx.clickEvent.count({ where: { eventId: id } }),
      ]);

      await tx.album.updateMany({ where: { eventId: id }, data: { eventId: null } });
      await tx.mediaAsset.updateMany({ where: { eventId: id }, data: { eventId: null } });
      await tx.clickEvent.updateMany({ where: { eventId: id }, data: { eventId: null } });
      await tx.ticketPhase.deleteMany({ where: { eventId: id } });
      await tx.eventArtist.deleteMany({ where: { eventId: id } });
      await tx.event.delete({ where: { id } });

      return { ticketPhases, eventArtists, albums, mediaAssets, clickEvents };
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "EVENT_DELETE",
      resource: "Event",
      resourceId: id,
      payload: {
        eventId: id,
        slug: existing.slug,
        title: existing.title,
        deletedCounts: {
          ticketPhases: counts.ticketPhases,
          eventArtists: counts.eventArtists,
        },
        unlinkedCounts: {
          albums: counts.albums,
          mediaAssets: counts.mediaAssets,
          clickEvents: counts.clickEvents,
        },
      },
    });

    try {
      revalidatePath("/");
      revalidatePath("/events");
      revalidatePath("/gallery");
      revalidatePath("/sitemap.xml");
      if (existing.slug) {
        revalidatePath(`/events/${existing.slug}`);
      }
    } catch {
      // safe fallback
    }

    return NextResponse.json({ success: true, counts });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to delete event";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

