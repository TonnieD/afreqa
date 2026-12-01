import Link from "next/link";
import Image from "next/image";
import { db, resolveMediaUrl } from "@afreqa/core";
import { Camera, Film, ArrowUpRight, Sparkles } from "lucide-react";
import { VideoPlayer } from "@/components/media/VideoPlayer";

export const revalidate = 300;

export const metadata = {
  title: "Visual Gallery & After-Movies | Afreqa Nairobi",
  description:
    "Explore high-energy photo archives and official after-movies capturing Kenya's electronic dance music movement.",
};

function parseFeaturedVideoUrl(
  rawUrl: string | null | undefined,
): { provider: "youtube" | "vimeo"; providerId: string } | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "youtu.be") {
    const id = parsed.pathname.slice(1).split("/")[0];
    if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) {
      return { provider: "youtube", providerId: id };
    }
    return null;
  }
  if (host === "www.youtube.com" || host === "youtube.com" || host === "m.youtube.com") {
    const v = parsed.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
      return { provider: "youtube", providerId: v };
    }
    const shortsOrEmbed = parsed.pathname.match(/^\/(?:shorts|embed)\/([a-zA-Z0-9_-]{11})(?:\/|$)/);
    if (shortsOrEmbed && shortsOrEmbed[1]) {
      return { provider: "youtube", providerId: shortsOrEmbed[1] };
    }
    return null;
  }
  if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
    const match = parsed.pathname.match(/^\/(?:video\/)?(\d{5,12})(?:\/|$)/);
    if (match && match[1]) {
      return { provider: "vimeo", providerId: match[1] };
    }
  }
  return null;
}

export default async function GalleryPage() {
  let albums: Array<{
    id: string;
    title: string;
    slug: string;
    description: string;
    coverUrl: string;
    photoCount: number;
    videoCount: number;
    year: string;
  }> = [];
  let featuredVideo: {
    provider: "youtube" | "vimeo";
    providerId: string;
    title: string;
  } | null = null;

  try {
    const [dbAlbums, videoSettings] = await Promise.all([
      db.album.findMany({
        where: { visibility: "PUBLISHED" },
        orderBy: { sortOrder: "asc" },
        include: {
          _count: { select: { media: true } },
        },
      }),
      db.siteSetting.findMany({
        where: {
          key: {
            in: [
              "gallery.featuredVideoEnabled",
              "gallery.featuredVideoUrl",
              "gallery.featuredVideoTitle",
            ],
          },
        },
      }),
    ]);

    albums = dbAlbums.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      description: a.description || "Festival edition visual archive",
      coverUrl: resolveMediaUrl(a.coverUrl || "/images/afreqa-live-crowd.jpg"),
      photoCount: a._count.media,
      videoCount: 0,
      year: new Date(a.createdAt).getFullYear().toString(),
    }));

    const settingsMap = new Map(videoSettings.map((s) => [s.key, s.value]));
    if (settingsMap.get("gallery.featuredVideoEnabled") === "true") {
      const parsedVideo = parseFeaturedVideoUrl(settingsMap.get("gallery.featuredVideoUrl"));
      if (parsedVideo) {
        featuredVideo = {
          ...parsedVideo,
          title:
            settingsMap.get("gallery.featuredVideoTitle")?.trim() ||
            "Official After-Movie",
        };
      }
    }
  } catch {
    // Return empty album list if DB is unavailable
  }

  return (
    <div className="space-y-16 pb-24">
      {/* 1. Gallery Header */}
      <section className="text-center px-4 max-w-4xl mx-auto pt-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-pink-400 text-xs font-mono font-bold tracking-widest uppercase mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Visual Archive</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-white uppercase tracking-tight">
          CAPTURED IN <span className="text-festival-gradient">THE FREQUENCY</span>
        </h1>
        <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto mt-4 leading-relaxed font-normal">
          Relive the euphoria. A sensory catalog of stage designs, transcendent crowd moments, and official after-movies recorded across Nairobi.
        </p>
      </section>

      {/* 2. Featured Official After-Movie (Only when enabled & configured in SiteSetting) */}
      {featuredVideo && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center gap-2">
            <Film className="w-4 h-4 text-pink-400" />
            <h2 className="font-display font-bold text-lg text-white uppercase tracking-wide">
              {featuredVideo.title}
            </h2>
          </div>

          <VideoPlayer
            title={featuredVideo.title}
            posterUrl="/images/afreqa-live-crowd.jpg"
            provider={featuredVideo.provider}
            providerId={featuredVideo.providerId}
          />
        </section>
      )}

      {/* 3. Festival Editions Albums Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-white/10 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-pink-400" />
            <h2 className="font-display font-bold text-xl text-white uppercase tracking-wide">
              Official Edition Albums
            </h2>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            {albums.length} Public Editions
          </span>
        </div>

        {albums.length === 0 ? (
          <div className="rounded-2xl bg-[#0f1117]/80 p-12 text-center border border-white/10">
            <p className="text-sm text-zinc-400">Visual gallery albums coming soon.</p>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {albums.map((album) => (
            <Link
              key={album.id}
              href={`/gallery/${album.slug}`}
              className="group rounded-3xl bg-[#0f1117]/80 backdrop-blur-md border border-white/10 overflow-hidden hover:border-pink-500/40 transition-all duration-300 shadow-xl hover:-translate-y-1"
            >
              <div className="relative aspect-[4/3] w-full bg-black overflow-hidden">
                <Image
                  src={album.coverUrl}
                  alt={album.title}
                  fill
                  unoptimized
                  className="object-cover group-hover:scale-105 transition duration-500 filter brightness-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                <div className="absolute top-3 right-3 flex items-center gap-2">
                  {album.slug === "halloween-alloy" && (
                    <span className="px-2 py-0.5 rounded-full bg-pink-500/20 border border-pink-500/30 text-pink-300 text-[10px] font-mono font-bold backdrop-blur-md">
                      Drive Vault
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-black/70 border border-white/20 text-white text-[10px] font-mono backdrop-blur-md">
                    {album.year}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 flex items-center gap-2 text-[11px] font-mono text-zinc-300">
                  <span className="flex items-center gap-1 bg-black/60 px-2 py-0.5 rounded">
                    <Camera className="w-3 h-3 text-pink-400" />
                    <span>{album.photoCount} photos</span>
                  </span>
                  <span className="flex items-center gap-1 bg-black/60 px-2 py-0.5 rounded">
                    <Film className="w-3 h-3 text-zinc-400" />
                    <span>{album.videoCount} video</span>
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg text-white group-hover:text-pink-400 transition-colors">
                    {album.title}
                  </h3>
                  <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-pink-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                </div>
                <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                  {album.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
        )}
      </section>
    </div>
  );
}

