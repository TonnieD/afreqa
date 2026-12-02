import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import {
  canWriteThemeSettings,
  db,
  DEFAULT_MAX_PAST_CHRONICLES,
  MAX_MAX_PAST_CHRONICLES,
  MIN_MAX_PAST_CHRONICLES,
  parseMaxPastChronicles,
  recordAuditLog,
  validateBatchASettingValue,
  validateThemeSettingsPatch,
} from "@afreqa/core";

function canManageSettings(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

const SETTING_KEYS = [
  "chronicles.maxPast",
  "community.enabled",
  "community.excludeAfreqaNights",
  "email.welcomeEnabled",
  "contact.adminNotifyMode",
  "music.pastPicksVisible",
  "gallery.featuredVideoEnabled",
  "gallery.featuredVideoUrl",
  "gallery.featuredVideoTitle",
  "site.instagramUrl",
  "site.tiktokUrl",
  "site.xUrl",
  "site.youtubeUrl",
  "site.whatsappChannelUrl",
  "site.contactEmail",
  "site.contactPhone",
  "site.footerTagline",
] as const;

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user || !canManageSettings(user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db.siteSetting.findMany({
    where: { key: { in: [...SETTING_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return NextResponse.json({
    maxPast: parseMaxPastChronicles(map.get("chronicles.maxPast")),
    communityEnabled: map.get("community.enabled") !== "false",
    excludeAfreqaNights: map.get("community.excludeAfreqaNights") !== "false",
    welcomeEnabled: map.get("email.welcomeEnabled") !== "false",
    adminNotifyMode:
      map.get("contact.adminNotifyMode") === "daily-digest" ? "daily-digest" : "immediate",
    pastPicksVisible: map.get("music.pastPicksVisible") !== "false",
    featuredVideoEnabled: map.get("gallery.featuredVideoEnabled") === "true",
    featuredVideoUrl: map.get("gallery.featuredVideoUrl") || "",
    featuredVideoTitle: map.get("gallery.featuredVideoTitle") || "",
    instagramUrl: map.get("site.instagramUrl") || "",
    tiktokUrl: map.get("site.tiktokUrl") || "",
    xUrl: map.get("site.xUrl") || "",
    youtubeUrl: map.get("site.youtubeUrl") || "",
    whatsappChannelUrl: map.get("site.whatsappChannelUrl") || "",
    contactEmail: map.get("site.contactEmail") || "",
    contactPhone: map.get("site.contactPhone") || "",
    footerTagline: map.get("site.footerTagline") || "",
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
    const parsedMaxPast = Number(body?.maxPast);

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

    const excludeAfreqaNights =
      typeof body?.excludeAfreqaNights === "boolean" ? body.excludeAfreqaNights : true;
    const welcomeEnabled =
      typeof body?.welcomeEnabled === "boolean" ? body.welcomeEnabled : true;
    const adminNotifyMode =
      body?.adminNotifyMode === "daily-digest" ? "daily-digest" : "immediate";
    const pastPicksVisible =
      typeof body?.pastPicksVisible === "boolean" ? body.pastPicksVisible : true;
    const featuredVideoEnabled =
      typeof body?.featuredVideoEnabled === "boolean" ? body.featuredVideoEnabled : false;

    const strField = (v: unknown) => (typeof v === "string" ? v.trim() : "");

    const batchAEntries: Array<{ key: string; value: string; description: string }> = [
      {
        key: "music.pastPicksVisible",
        value: pastPicksVisible ? "true" : "false",
        description: "Show Past Picks list on /music",
      },
      {
        key: "gallery.featuredVideoEnabled",
        value: featuredVideoEnabled ? "true" : "false",
        description: "Enable featured video block on /gallery",
      },
      {
        key: "gallery.featuredVideoUrl",
        value: strField(body?.featuredVideoUrl),
        description: "YouTube or Vimeo URL for /gallery featured video",
      },
      {
        key: "gallery.featuredVideoTitle",
        value: strField(body?.featuredVideoTitle),
        description: "Title for /gallery featured video (max 120 chars)",
      },
      {
        key: "site.instagramUrl",
        value: strField(body?.instagramUrl),
        description: "Official Instagram URL",
      },
      {
        key: "site.tiktokUrl",
        value: strField(body?.tiktokUrl),
        description: "Official TikTok URL",
      },
      {
        key: "site.xUrl",
        value: strField(body?.xUrl),
        description: "Official X (Twitter) URL",
      },
      {
        key: "site.youtubeUrl",
        value: strField(body?.youtubeUrl),
        description: "Official YouTube URL",
      },
      {
        key: "site.whatsappChannelUrl",
        value: strField(body?.whatsappChannelUrl),
        description: "Official WhatsApp Channel URL",
      },
      {
        key: "site.contactEmail",
        value: strField(body?.contactEmail),
        description: "Public contact email shown on /contact",
      },
      {
        key: "site.contactPhone",
        value: strField(body?.contactPhone),
        description: "Public contact phone / WhatsApp number",
      },
      {
        key: "site.footerTagline",
        value: strField(body?.footerTagline),
        description: "Short tagline shown in site footer",
      },
    ];

    for (const entry of batchAEntries) {
      const validationError = validateBatchASettingValue(entry.key, entry.value);
      if (validationError) {
        return NextResponse.json({ error: validationError }, { status: 400 });
      }
    }

    const hasThemePayload =
      body?.themeMode !== undefined ||
      body?.themeSeason !== undefined ||
      body?.themeStartsAt !== undefined ||
      body?.themeEndsAt !== undefined;

    const themeEntries: Array<{ key: string; value: string; description: string }> = [];
    if (hasThemePayload) {
      const gate = canWriteThemeSettings(user.role, process.env);
      if (!gate.ok) {
        return NextResponse.json({ error: gate.error }, { status: gate.status });
      }
      const validatedTheme = validateThemeSettingsPatch({
        mode: body?.themeMode,
        season: body?.themeSeason,
        startsAt: body?.themeStartsAt,
        endsAt: body?.themeEndsAt,
      });
      if (!validatedTheme.ok) {
        return NextResponse.json({ error: validatedTheme.error }, { status: 400 });
      }
      themeEntries.push(
        {
          key: "theme.mode",
          value: validatedTheme.data.mode,
          description: "Seasonal theme mode: auto | on | off",
        },
        {
          key: "theme.season",
          value: validatedTheme.data.season,
          description: "Active seasonal theme identifier",
        },
        {
          key: "theme.startsAt",
          value: validatedTheme.data.startsAt,
          description: "Seasonal theme start timestamp (Africa/Nairobi)",
        },
        {
          key: "theme.endsAt",
          value: validatedTheme.data.endsAt,
          description: "Seasonal theme end timestamp (Africa/Nairobi)",
        },
      );
    }

    const maxPastStr = String(parsedMaxPast ?? DEFAULT_MAX_PAST_CHRONICLES);
    const communityEnabledStr = body.communityEnabled ? "true" : "false";
    const excludeAfreqaNightsStr = excludeAfreqaNights ? "true" : "false";
    const welcomeEnabledStr = welcomeEnabled ? "true" : "false";

    const allEntries: Array<{ key: string; value: string; description: string }> = [
      {
        key: "chronicles.maxPast",
        value: maxPastStr,
        description: "Maximum number of past events shown in Past Chronicles (0-12)",
      },
      {
        key: "community.enabled",
        value: communityEnabledStr,
        description: "Controls visibility of the EDM Events This Week community section",
      },
      {
        key: "community.excludeAfreqaNights",
        value: excludeAfreqaNightsStr,
        description: "Hide community listings on the same Nairobi night as a published Afreqa event",
      },
      {
        key: "email.welcomeEnabled",
        value: welcomeEnabledStr,
        description: "Send welcome email after subscriber verification",
      },
      {
        key: "contact.adminNotifyMode",
        value: adminNotifyMode,
        description: "Contact/partner/vendor admin notification mode: immediate or daily-digest",
      },
      ...batchAEntries,
      ...themeEntries,
    ];

    await db.$transaction(
      allEntries.map((entry) =>
        db.siteSetting.upsert({
          where: { key: entry.key },
          update: { value: entry.value },
          create: {
            key: entry.key,
            value: entry.value,
            description: entry.description,
          },
        }),
      ),
    );

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "SETTINGS_UPDATE",
      resource: "SiteSetting",
      payload: Object.fromEntries(allEntries.map((e) => [e.key, e.value])),
    });

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath("/this-week");
    revalidatePath("/events/[slug]", "page");
    revalidatePath("/music");
    revalidatePath("/gallery");
    revalidatePath("/about");
    revalidatePath("/contact");
    revalidatePath("/faq");
    revalidatePath("/api/whatsapp/vcard");
    revalidatePath("/sitemap.xml");

    return NextResponse.json({
      maxPast: parsedMaxPast,
      communityEnabled: body.communityEnabled,
      excludeAfreqaNights,
      welcomeEnabled,
      adminNotifyMode,
      pastPicksVisible,
      featuredVideoEnabled,
      featuredVideoUrl: strField(body?.featuredVideoUrl),
      featuredVideoTitle: strField(body?.featuredVideoTitle),
      instagramUrl: strField(body?.instagramUrl),
      tiktokUrl: strField(body?.tiktokUrl),
      xUrl: strField(body?.xUrl),
      youtubeUrl: strField(body?.youtubeUrl),
      whatsappChannelUrl: strField(body?.whatsappChannelUrl),
      contactEmail: strField(body?.contactEmail),
      contactPhone: strField(body?.contactPhone),
      footerTagline: strField(body?.footerTagline),
    });
  } catch (err) {
    console.error("[admin/settings PATCH]", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
