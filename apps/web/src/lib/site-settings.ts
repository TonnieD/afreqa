import { db } from "@afreqa/core";

export interface PublicSiteLinks {
  instagramUrl: string;
  tiktokUrl: string;
  xUrl: string;
  youtubeUrl: string;
  whatsappChannelUrl: string;
  contactEmail: string;
  contactPhone: string;
  footerTagline: string;
}

const SITE_KEYS = [
  "site.instagramUrl",
  "site.tiktokUrl",
  "site.xUrl",
  "site.youtubeUrl",
  "site.whatsappChannelUrl",
  "site.contactEmail",
  "site.contactPhone",
  "site.footerTagline",
  "whatsapp.community_url",
] as const;

export async function getPublicSiteLinks(): Promise<PublicSiteLinks> {
  try {
    const rows = await db.siteSetting.findMany({
      where: { key: { in: [...SITE_KEYS] } },
      select: { key: true, value: true },
    });
    const map = new Map(rows.map((r) => [r.key, (r.value || "").trim()]));

    return {
      instagramUrl: map.get("site.instagramUrl") || "",
      tiktokUrl: map.get("site.tiktokUrl") || "",
      xUrl: map.get("site.xUrl") || "",
      youtubeUrl: map.get("site.youtubeUrl") || "",
      whatsappChannelUrl:
        map.get("site.whatsappChannelUrl") ||
        map.get("whatsapp.community_url") ||
        "",
      contactEmail: map.get("site.contactEmail") || "",
      contactPhone:
        map.get("site.contactPhone") || (process.env.WHATSAPP_PHONE || "").trim(),
      footerTagline:
        map.get("site.footerTagline") || "Kenya's Hub for Electronic Dance Music.",
    };
  } catch {
    return {
      instagramUrl: "",
      tiktokUrl: "",
      xUrl: "",
      youtubeUrl: "",
      whatsappChannelUrl: "",
      contactEmail: "",
      contactPhone: (process.env.WHATSAPP_PHONE || "").trim(),
      footerTagline: "Kenya's Hub for Electronic Dance Music.",
    };
  }
}
