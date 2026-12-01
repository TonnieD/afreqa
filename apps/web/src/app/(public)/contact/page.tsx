import React from "react";
import { getPublicSiteLinks } from "@/lib/site-settings";
import { ContactPageClient } from "@/components/festival/ContactPageClient";

export const revalidate = 300;

export default async function ContactPage() {
  const siteLinks = await getPublicSiteLinks();
  return <ContactPageClient siteLinks={siteLinks} />;
}
