import { NextResponse } from "next/server";
import { defaultWhatsAppProvider } from "@afreqa/core";
import { getPublicSiteLinks } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteLinks = await getPublicSiteLinks();
  const vcard = defaultWhatsAppProvider.generateVCard({
    name: "Afreqa Nairobi",
    org: "Afreqa Productions Ltd",
    title: "Official EDM Community & Event Desk",
    phone: siteLinks.contactPhone || "",
    email: siteLinks.contactEmail || undefined,
    url: process.env.NEXT_PUBLIC_APP_URL || "https://afreqa.com",
    note: "Official Afreqa Nairobi contact. Save this contact for festival announcements, lineups, and ticket drops.",
  });

  return new NextResponse(vcard, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="afreqa.vcf"',
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
