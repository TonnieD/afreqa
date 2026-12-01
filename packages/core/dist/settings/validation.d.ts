export interface ParsedFeaturedVideo {
    provider: "youtube" | "vimeo";
    providerId: string;
}
/**
 * Parses and validates a YouTube or Vimeo HTTPS URL for the gallery featured video.
 * Rejects credentials, non-HTTPS protocols, and unrecognized hosts.
 */
export declare function parseFeaturedVideoUrl(rawUrl: string | null | undefined): ParsedFeaturedVideo | null;
/**
 * Validates a single SiteSetting key/value update for Batch A site, music, and gallery keys.
 * Returns null if valid, or a user-facing error message if invalid.
 */
export declare function validateBatchASettingValue(key: string, value: string): string | null;
//# sourceMappingURL=validation.d.ts.map