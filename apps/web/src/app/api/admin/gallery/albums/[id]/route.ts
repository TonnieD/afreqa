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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "gallery:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await db.album.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Album not found" }, { status: 404 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const title = typeof body.title === "string" ? stripControlChars(body.title).trim() : existing.title;
    const slug =
      typeof body.slug === "string"
        ? stripControlChars(body.slug).trim().toLowerCase()
        : existing.slug;
    const description =
      typeof body.description === "string"
        ? stripControlChars(body.description).trim() || null
        : existing.description;
    const coverUrl =
      typeof body.coverUrl === "string"
        ? stripControlChars(body.coverUrl).trim() || null
        : existing.coverUrl;
    const eventId =
      body.eventId === null || body.eventId === ""
        ? null
        : typeof body.eventId === "string"
        ? body.eventId.trim()
        : existing.eventId;
    const rawVisibility =
      typeof body.visibility === "string" ? body.visibility.toUpperCase() : existing.visibility;
    const visibility = rawVisibility === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
    const rawPhotosUrl =
      typeof body.photosUrl === "string" ? body.photosUrl.trim() : existing.photosUrl || "";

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

    const updated = await db.album.update({
      where: { id },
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
      action: "ALBUM_UPDATE",
      resource: "Album",
      resourceId: id,
      payload: { title: updated.title, slug: updated.slug, visibility: updated.visibility },
    });

    revalidatePath("/gallery");
    revalidatePath(`/gallery/${existing.slug}`);
    revalidatePath(`/gallery/${updated.slug}`);
    revalidatePath("/events");
    revalidatePath("/events/[slug]", "page");
    revalidatePath("/sitemap.xml");

    return NextResponse.json(updated);
  } catch (err) {
    console.error("[admin/gallery/albums/[id] PATCH]", err);
    return NextResponse.json({ error: "Failed to update album" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "gallery:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await db.album.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Album not found" }, { status: 404 });
  }

  await db.album.delete({ where: { id } });

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: "ALBUM_DELETE",
    resource: "Album",
    resourceId: id,
    payload: { title: existing.title, slug: existing.slug },
  });

  revalidatePath("/gallery");
  revalidatePath(`/gallery/${existing.slug}`);
  revalidatePath("/events");
  revalidatePath("/events/[slug]", "page");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ ok: true });
}
