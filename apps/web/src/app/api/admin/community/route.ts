import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import { validateCommunityEventPayload } from "@/lib/community-validation";
import {
  db,
  getCommunityEventEndTime,
  hasPermission,
  recordAuditLog,
} from "@afreqa/core";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:read")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const listings = await db.communityEvent.findMany({
    orderBy: { startsAt: "asc" },
  });
  return NextResponse.json(listings);
}

export async function POST(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const validated = validateCommunityEventPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const created = await db.communityEvent.create({
      data: {
        ...validated.data,
        createdById: user.id,
      },
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "COMMUNITY_EVENT_CREATE",
      resource: "CommunityEvent",
      resourceId: created.id,
      payload: { title: created.title, status: created.status },
    });

    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath("/this-week");

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[admin/community POST]", err);
    return NextResponse.json({ error: "Failed to create listing" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { confirmDeleteAllPast?: boolean };
    if (body.confirmDeleteAllPast !== true) {
      return NextResponse.json(
        { error: "Confirmation required to delete all past listings." },
        { status: 400 },
      );
    }

    const now = new Date();
    const all = await db.communityEvent.findMany({
      select: { id: true, startsAt: true, endsAt: true },
    });
    const pastIds = all
      .filter((item) => getCommunityEventEndTime(item).getTime() <= now.getTime())
      .map((item) => item.id);

    if (pastIds.length === 0) {
      return NextResponse.json({ deletedCount: 0 });
    }

    const result = await db.communityEvent.deleteMany({
      where: { id: { in: pastIds } },
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "COMMUNITY_EVENT_DELETE_ALL_PAST",
      resource: "CommunityEvent",
      payload: { deletedCount: result.count },
    });

    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath("/this-week");

    return NextResponse.json({ deletedCount: result.count });
  } catch (err) {
    console.error("[admin/community DELETE]", err);
    return NextResponse.json({ error: "Failed to delete past listings" }, { status: 500 });
  }
}
