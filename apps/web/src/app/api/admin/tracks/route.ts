import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import {
  db,
  hasPermission,
  recordAuditLog,
} from "@afreqa/core";
import { validateTrackPayload } from "@/lib/track-validation";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:read")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tracks = await db.trackOfTheWeek.findMany({
    orderBy: { startsAt: "desc" },
  });
  return NextResponse.json(tracks);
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
    const validated = validateTrackPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const created = await db.trackOfTheWeek.create({
      data: {
        ...validated.data,
        createdById: user.id,
      },
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "TRACK_CREATE",
      resource: "TrackOfTheWeek",
      resourceId: created.id,
      payload: { title: created.title, artist: created.artist, provider: created.provider },
    });

    revalidatePath("/music");
    revalidatePath("/");

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[admin/tracks POST]", err);
    return NextResponse.json({ error: "Failed to create track pick" }, { status: 500 });
  }
}
