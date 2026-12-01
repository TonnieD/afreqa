import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import { validateCommunityEventPayload } from "@/lib/community-validation";
import { db, hasPermission, recordAuditLog } from "@afreqa/core";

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
  const existing = await db.communityEvent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;

    // Support quick status toggle when only { status } is sent
    if (
      Object.keys(body).length === 1 &&
      typeof body.status === "string"
    ) {
      const nextStatus = body.status.trim().toUpperCase();
      if (nextStatus !== "DRAFT" && nextStatus !== "PUBLISHED") {
        return NextResponse.json(
          { error: "Status must be DRAFT or PUBLISHED." },
          { status: 400 },
        );
      }
      const updated = await db.communityEvent.update({
        where: { id },
        data: { status: nextStatus },
      });
      await recordAuditLog({
        userId: user.id,
        userEmail: user.email,
        action: "COMMUNITY_EVENT_STATUS",
        resource: "CommunityEvent",
        resourceId: id,
        payload: { title: updated.title, status: updated.status },
      });
      revalidatePath("/");
      revalidatePath("/events");
      revalidatePath("/this-week");
      return NextResponse.json(updated);
    }

    const validated = validateCommunityEventPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const updated = await db.communityEvent.update({
      where: { id },
      data: validated.data,
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "COMMUNITY_EVENT_UPDATE",
      resource: "CommunityEvent",
      resourceId: id,
      payload: { title: updated.title, status: updated.status },
    });

    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath("/this-week");

    return NextResponse.json(updated);
  } catch (err) {
    console.error("[admin/community/[id] PATCH]", err);
    return NextResponse.json({ error: "Failed to update listing" }, { status: 500 });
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
  const existing = await db.communityEvent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  await db.communityEvent.delete({ where: { id } });

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: "COMMUNITY_EVENT_DELETE",
    resource: "CommunityEvent",
    resourceId: id,
    payload: { title: existing.title },
  });

  revalidatePath("/");
  revalidatePath("/events");
  revalidatePath("/this-week");

  return NextResponse.json({ ok: true });
}
