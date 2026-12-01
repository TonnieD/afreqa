import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import { db, hasPermission, recordAuditLog } from "@afreqa/core";
import { validateTrackPayload } from "@/lib/track-validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await db.trackOfTheWeek.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Track pick not found" }, { status: 404 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;

    if (Object.keys(body).length === 1 && typeof body.status === "string") {
      const nextStatus = body.status.trim().toUpperCase();
      if (nextStatus !== "DRAFT" && nextStatus !== "PUBLISHED") {
        return NextResponse.json({ error: "Status must be DRAFT or PUBLISHED." }, { status: 400 });
      }
      const updated = await db.trackOfTheWeek.update({
        where: { id },
        data: { status: nextStatus },
      });
      await recordAuditLog({
        userId: user.id,
        userEmail: user.email,
        action: "TRACK_STATUS",
        resource: "TrackOfTheWeek",
        resourceId: id,
        payload: { title: updated.title, status: updated.status },
      });
      revalidatePath("/music");
      revalidatePath("/");
      return NextResponse.json(updated);
    }

    const validated = validateTrackPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const updated = await db.trackOfTheWeek.update({
      where: { id },
      data: validated.data,
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "TRACK_UPDATE",
      resource: "TrackOfTheWeek",
      resourceId: id,
      payload: { title: updated.title, artist: updated.artist, status: updated.status },
    });

    revalidatePath("/music");
    revalidatePath("/");

    return NextResponse.json(updated);
  } catch (err) {
    console.error("[admin/tracks/[id] PATCH]", err);
    return NextResponse.json({ error: "Failed to update track pick" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await db.trackOfTheWeek.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Track pick not found" }, { status: 404 });
  }

  await db.trackOfTheWeek.delete({ where: { id } });

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: "TRACK_DELETE",
    resource: "TrackOfTheWeek",
    resourceId: id,
    payload: { title: existing.title, artist: existing.artist },
  });

  revalidatePath("/music");
  revalidatePath("/");

  return NextResponse.json({ ok: true });
}
