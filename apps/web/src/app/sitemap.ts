import { MetadataRoute } from "next";
import { db, partitionPastChronicles } from "@afreqa/core";
import { getMaxPastChronicles } from "@/lib/public-events";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://afreqa.com";

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/events`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/this-week`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/legal/privacy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/legal/terms`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/legal/cookies`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/legal/data-request`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  try {
    const [events, albums, maxPast] = await Promise.all([
      db.event.findMany({
        where: { status: "PUBLISHED" },
        select: { id: true, slug: true, status: true, date: true, doorsClose: true, isFeatured: true, updatedAt: true },
      }),
      db.album.findMany({
        where: { visibility: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
      getMaxPastChronicles(),
    ]);

    const { hiddenPast } = partitionPastChronicles(events, maxPast);
    const hiddenIds = new Set(hiddenPast.map((e) => e.id));

    const eventRoutes: MetadataRoute.Sitemap = events
      .filter((event) => !hiddenIds.has(event.id))
      .map((event) => ({
        url: `${baseUrl}/events/${event.slug}`,
        lastModified: event.updatedAt,
        changeFrequency: "weekly",
        priority: 0.9,
      }));

    const albumRoutes: MetadataRoute.Sitemap = albums.map((album) => ({
      url: `${baseUrl}/gallery/${album.slug}`,
      lastModified: album.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...eventRoutes, ...albumRoutes];
  } catch {
    return staticRoutes;
  }
}

