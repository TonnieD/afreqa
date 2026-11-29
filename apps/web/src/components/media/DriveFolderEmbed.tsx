import {
  buildGoogleDriveEmbedUrl,
  buildGoogleDriveFolderUrl,
} from "@afreqa/core/events";

interface DriveFolderEmbedProps {
  folderId: string;
  title: string;
}

export function DriveFolderEmbed({ folderId, title }: DriveFolderEmbedProps) {
  const embedUrl = buildGoogleDriveEmbedUrl(folderId);
  const fallbackUrl = buildGoogleDriveFolderUrl(folderId);

  return (
    <div className="space-y-3">
      <div className="relative w-full h-[520px] sm:h-[620px] rounded-2xl overflow-hidden border border-white/10 bg-[#0f1117] shadow-2xl">
        <iframe
          src={embedUrl}
          title={`${title} — Google Drive photo gallery`}
          loading="lazy"
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-popups"
          className="w-full h-full border-0 bg-white"
        />
      </div>
      <p className="text-xs font-mono text-zinc-400 text-right">
        Photos not loading?{" "}
        <a
          href={fallbackUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-pink-400 hover:text-white underline transition-colors"
        >
          Open them on Drive
        </a>
      </p>
    </div>
  );
}
