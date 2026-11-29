/**
 * Browser-safe media URL resolver.
 * Resolves a stored media reference (static path, external URL, or storage key)
 * into a browser-usable URL.
 */
export declare function resolveMediaUrl(keyOrUrl: string | null | undefined, provider?: {
    getUrl(key: string): string;
}): string;
//# sourceMappingURL=media-url.d.ts.map