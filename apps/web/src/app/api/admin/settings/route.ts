import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import {
  db,
  DEFAULT_MAX_PAST_CHRONICLES,
  MAX_MAX_PAST_CHRONICLES,
  MIN_MAX_PAST_CHRONICLES,
  parseMaxPastChronicles,
  recordAuditLog,
} from "@afreqa/core";

function canManageSettings(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user || !canManageSettings(user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db.siteSetting.findMany({
    where: { key: { in: ["chronicles.maxPast", "community.enabled"] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return NextResponse.json({
    maxPast: parseMaxPastChronicles(map.get("chronicles.maxPast")),
    communityEnabled: map.get("community.enabled") !== "false",
  });
}

export async function PATCH(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !canManageSettings(user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawMaxPast = body?.maxPast;
    const parsedMaxPast = Number(rawMaxPast);

    if (
      !Number.isInteger(parsedMaxPast) ||
      parsedMaxPast < MIN_MAX_PAST_CHRONICLES ||
      parsedMaxPast > MAX_MAX_PAST_CHRONICLES
    ) {
      return NextResponse.json(
        {
          error: `chronicles.maxPast must be an integer between ${MIN_MAX_PAST_CHRONICLES} and ${MAX_MAX_PAST_CHRONICLES}.`,
        },
        { status: 400 },
      );
    }

    if (typeof body?.communityEnabled !== "boolean") {
      return NextResponse.json(
        { error: "communityEnabled must be a boolean." },
        { status: 400 },
      );
    }

    const maxPastStr = String(parsedMaxPast ?? DEFAULT_MAX_PAST_CHRONICLES);
    const communityEnabledStr = body.communityEnabled ? "true" : "false";

    await db.$transaction([
      db.siteSetting.upsert({
        where: { key: "chronicles.maxPast" },
        update: { value: maxPastStr },
        create: {
          key: "chronicles.maxPast",
          value: maxPastStr,
          description: "Maximum number of past events shown in Past Chronicles (0-12)",
        },
      }),
      db.siteSetting.upsert({
        where: { key: "community.enabled" },
        update: { value: communityEnabledStr },
        create: {
          key: "community.enabled",
          value: communityEnabledStr,
          description: "Controls visibility of the EDM Events This Weekend community section",
        },
      }),
    ]);

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "SETTINGS_UPDATE",
      resource: "SiteSetting",
      payload: {
        "chronicles.maxPast": maxPastStr,
        "community.enabled": communityEnabledStr,
      },
    });

    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath("/events/[slug]", "page");
    revalidatePath("/sitemap.xml");

    return NextResponse.json({
      maxPast: parsedMaxPast,
      communityEnabled: body.communityEnabled,
    });
  } catch (err) {
    console.error("[admin/settings PATCH]", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
