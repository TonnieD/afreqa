import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import {
  db,
  extractGoogleDriveFolderId,
  hasPermission,
  recordAuditLog,
  stripControlChars,
} from "@afreqa/core";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "gallery:read")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const albums = await db.album.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      event: { select: { id: true, title: true, slug: true } },
      _count: { select: { media: true } },
    },
  });

  return NextResponse.json(albums);
}

export async function POST(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "gallery:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const title = typeof body.title === "string" ? stripControlChars(body.title).trim() : "";
    const slug = typeof body.slug === "string" ? stripControlChars(body.slug).trim().toLowerCase() : "";
    const description =
      typeof body.description === "string" ? stripControlChars(body.description).trim() || null : null;
    const coverUrl =
      typeof body.coverUrl === "string" ? stripControlChars(body.coverUrl).trim() || null : null;
    const eventId =
      typeof body.eventId === "string" && body.eventId.trim() ? body.eventId.trim() : null;
    const rawVisibility = typeof body.visibility === "string" ? body.visibility.toUpperCase() : "DRAFT";
    const visibility = rawVisibility === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
    const rawPhotosUrl =
      typeof body.photosUrl === "string" ? body.photosUrl.trim() : "";

    if (!title || !slug) {
      return NextResponse.json({ error: "Title and slug are required." }, { status: 400 });
    }
    if (!/^[a-z0-9-]+$/.test(slug)) {
      return NextResponse.json(
        { error: "Slug may contain only lowercase letters, numbers, and hyphens." },
        { status: 400 },
      );
    }

    if (rawPhotosUrl && !extractGoogleDriveFolderId(rawPhotosUrl)) {
      return NextResponse.json(
        {
          error:
            "Enter a valid Google Drive folder link (https://drive.google.com/drive/folders/...).",
        },
        { status: 400 },
      );
    }

    const existing = await db.album.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: `An album with slug "${slug}" already exists.` },
        { status: 409 },
      );
    }

    const created = await db.album.create({
      data: {
        title,
        slug,
        description,
        coverUrl,
        photosUrl: rawPhotosUrl || null,
        eventId,
        visibility,
      },
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "ALBUM_CREATE",
      resource: "Album",
      resourceId: created.id,
      payload: { title: created.title, slug: created.slug, visibility: created.visibility },
    });

    revalidatePath("/gallery");
    revalidatePath(`/gallery/${created.slug}`);
    revalidatePath("/events");
    revalidatePath("/events/[slug]", "page");
    revalidatePath("/sitemap.xml");

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[admin/gallery/albums POST]", err);
    return NextResponse.json({ error: "Failed to create album" }, { status: 500 });
  }
}
