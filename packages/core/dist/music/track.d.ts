export type TrackProviderName = "SPOTIFY" | "SOUNDCLOUD" | "YOUTUBE";
export interface ParsedTrackSource {
    provider: TrackProviderName;
    embedId: string;
    canonicalUrl: string;
    embedUrl: string;
}
export interface TrackSelectionInput {
    id: string;
    startsAt: Date | string;
    status: string;
}
export declare function buildTrackEmbedUrl(provider: TrackProviderName, embedId: string): string;
export declare function parseTrackSourceUrl(provider: TrackProviderName, rawUrl: string): {
    ok: true;
    value: ParsedTrackSource;
} | {
    ok: false;
    error: string;
};
/**
 * Auto-detects the track provider from a pasted https:// track link and validates it.
 */
export declare function detectTrackProviderFromUrl(rawUrl: string): TrackProviderName | null;
export declare function parseAnyTrackSourceUrl(rawUrl: string): {
    ok: true;
    value: ParsedTrackSource;
} | {
    ok: false;
    error: string;
};
export declare function selectCurrentTrackPick<T extends TrackSelectionInput>(picks: T[], now?: Date): T | null;
export declare function selectPastTrackPicks<T extends TrackSelectionInput>(picks: T[], now?: Date, limit?: number): T[];
/**
 * Returns next Monday 00:00 Africa/Nairobi formatted for datetime-local inputs.
 */
export declare function getNextMondayNairobiInput(now?: Date): string;
//# sourceMappingURL=track.d.ts.map