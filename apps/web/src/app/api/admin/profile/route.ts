import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import { db, recordAuditLog, sanitizeDisplayName } from "@afreqa/core";

export async function PATCH(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawName = typeof body?.name === "string" ? body.name : "";
    const validated = sanitizeDisplayName(rawName);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const updated = await db.user.update({
      where: { id: user.id },
      data: { name: validated.value },
      select: { id: true, email: true, name: true, role: true },
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "PROFILE_UPDATE",
      resource: "User",
      resourceId: user.id,
      payload: { name: validated.value },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("[admin/profile PATCH]", err);
    return NextResponse.json({ error: "Failed to update display name" }, { status: 500 });
  }
}
