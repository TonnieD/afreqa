import { notFound } from "next/navigation";
import Link from "next/link";
import { db, extractGoogleDriveFolderId, resolveMediaUrl } from "@afreqa/core";
import { ShieldAlert, ArrowLeft, Camera, Film, FolderHeart, ArrowUpRight } from "lucide-react";
import { AlbumView } from "@/components/media/AlbumView";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { DriveFolderEmbed } from "@/components/media/DriveFolderEmbed";
import { parseEventMetadata } from "@/lib/event-metadata";

export const revalidate = 300;

interface AlbumPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: AlbumPageProps) {
  const { slug } = await params;
  return {
    title: `${slug.replace(/-/g, " ").toUpperCase()} Archive | Afreqa Gallery`,
    description: `Browse official photos and videos from the ${slug} festival edition in Nairobi.`,
  };
}

export default async function AlbumDetailPage({ params }: AlbumPageProps) {
  const { slug } = await params;

  let albumData: {
    id: string;
    title: string;
    description: string | null;
    downloadProtection: "DISABLED" | "DETERRENT";
    photos: Array<{
      id: string;
      originalUrl: string;
      responsiveUrls?: { thumb?: string; medium?: string; full?: string } | null;
      caption?: string | null;
      photographerCredit?: string | null;
    }>;
    videos: Array<{
      id: string;
      title?: string;
      provider?: string | null;
      providerId?: string | null;
      posterUrl?: string | null;
      originalUrl?: string | null;
    }>;
  } | null = null;

  let photosUrl: string | null = null;
  const isDemoOrPublicBlob =
    process.env.DEMO_BANNER === "true" || process.env.STORAGE_DRIVER === "vercel-blob";

  try {
    const dbAlbum = await db.album.findUnique({
      where: { slug },
      include: {
        event: true,
        media: {
          where: { status: "READY" },
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    if (dbAlbum && dbAlbum.visibility === "PUBLISHED") {
      if (dbAlbum.photosUrl) {
        photosUrl = dbAlbum.photosUrl;
      } else if (dbAlbum.event) {
        const meta = parseEventMetadata(dbAlbum.event.description, dbAlbum.event.date);
        photosUrl = dbAlbum.event.photosUrl || meta.photosUrl;
      }
      albumData = {
        id: dbAlbum.id,
        title: dbAlbum.title,
        description: dbAlbum.description,
        downloadProtection: dbAlbum.downloadProtection as "DISABLED" | "DETERRENT",
        photos: dbAlbum.media
          .filter((m) => m.type === "PHOTO")
          .map((m) => {
            const resp = m.responsiveUrls as { thumb?: string; medium?: string; full?: string } | null;
            return {
              id: m.id,
              originalUrl: resolveMediaUrl(m.originalUrl),
              responsiveUrls: resp
                ? {
                    thumb: resp.thumb ? resolveMediaUrl(resp.thumb) : undefined,
                    medium: resp.medium ? resolveMediaUrl(resp.medium) : undefined,
                    full: resp.full ? resolveMediaUrl(resp.full) : undefined,
                  }
                : null,
              caption: m.caption,
              photographerCredit: m.photographerCredit,
            };
          }),
        videos: dbAlbum.media
          .filter((m) => m.type === "VIDEO_UPLOAD" || m.type === "VIDEO_EMBED")
          .map((m) => ({
            id: m.id,
            title: m.caption || "Festival Video",
            provider: m.provider,
            providerId: m.providerId,
            posterUrl: m.posterUrl,
            originalUrl: m.originalUrl,
          })),
      };
    }
  } catch {
    // If DB offline
  }

  if (!albumData) {
    notFound();
  }

  const driveFolderId = extractGoogleDriveFolderId(photosUrl);

  return (
    <div className="space-y-12 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
      {/* Back button & Header */}
      <div>
        <Link
          href="/gallery"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-pink-400 transition mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Albums</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-wide">
              <span className="text-turquoise-gradient">{albumData.title}</span>
            </h1>
            {albumData.description && (
              <p className="text-sm text-zinc-300 mt-2 max-w-2xl leading-relaxed">
                {albumData.description}
              </p>
            )}
          </div>

          {!isDemoOrPublicBlob && albumData.downloadProtection === "DETERRENT" && (
            <div className="shrink-0 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pink-500/10 border border-pink-500/30 text-pink-400 text-xs font-mono">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Right-Click & Drag Deterred</span>
            </div>
          )}
        </div>

        {/* Embedded Google Drive Photos Grid */}
        {driveFolderId && (
          <div className="mt-6">
            <DriveFolderEmbed folderId={driveFolderId} title={albumData.title} />
          </div>
        )}
      </div>

      {/* Video Section if available */}
      {albumData.videos.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-pink-400" />
            <h2 className="font-display font-bold text-lg text-white uppercase tracking-wide">
              Official Video Recap
            </h2>
          </div>
          <div className="max-w-4xl">
            {albumData.videos.map((vid) => (
              <VideoPlayer
                key={vid.id}
                title={vid.title}
                provider={vid.provider}
                providerId={vid.providerId}
                src={vid.originalUrl}
                posterUrl={vid.posterUrl || "/images/afreqa-halloween-alloy.jpg"}
              />
            ))}
          </div>
        </section>
      )}

      {/* Photos Section */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-pink-400" />
          <h2 className="font-display font-bold text-lg text-white uppercase tracking-wide">
            Photo Archive Highlights ({albumData.photos.length} Featured)
          </h2>
        </div>

        <AlbumView
          photos={albumData.photos}
          downloadProtection={isDemoOrPublicBlob ? "DISABLED" : albumData.downloadProtection}
        />
      </section>

      {/* Google Drive Live Folder Browser */}
      {slug === "halloween-alloy" && (
        <section className="space-y-4 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <FolderHeart className="w-5 h-5 text-pink-400" />
              <div>
                <h2 className="font-display font-bold text-lg text-white uppercase tracking-wide">
                  Google Drive Live Vault Explorer
                </h2>
                <p className="text-xs text-zinc-400">
                  Full uncompressed gallery synced directly from the Afreqa photography team.
                </p>
              </div>
            </div>
            <a
              href={process.env.NEXT_PUBLIC_HALLOWEEN_PHOTOS_URL || "https://drive.google.com/drive/folders/1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-mono text-pink-400 transition"
            >
              <span>Open in Full Google Drive</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="rounded-3xl border border-white/15 overflow-hidden bg-black/80 shadow-2xl">
            <div className="bg-[#12141c] px-4 py-3 border-b border-white/10 flex items-center justify-between text-xs font-mono text-zinc-400">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-zinc-200">Google Drive: Afreqa Halloween XP</span>
              </div>
              <span className="text-[11px] text-zinc-500 hidden sm:inline">Drive Folder ID: 1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA</span>
            </div>
            <iframe
              src="https://drive.google.com/embeddedfolderview?id=1EKHSU4PsGTeNACb7GM6ST-mGbslRuiKA#grid"
              className="w-full h-[620px] border-0 bg-[#0c0d12]"
              title="Afreqa Halloween Google Drive Vault"
              loading="lazy"
              allow="fullscreen"
            />
          </div>
        </section>
      )}
    </div>
  );
}

