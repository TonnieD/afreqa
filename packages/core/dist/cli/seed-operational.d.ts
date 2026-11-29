import { PrismaClient } from "../../generated/prisma/index.js";
export interface OperationalSeedOptions {
    dryRun: boolean;
    confirm: boolean;
    forceUpdate?: boolean;
    hustleSasaUrl?: string;
}
export interface OperationalSeedDiffItem {
    model: string;
    key: string;
    changedFields: string[];
}
export interface OperationalSeedSummary {
    dryRun: boolean;
    forceUpdate: boolean;
    counts: {
        siteSettings: number;
        artists: number;
        events: number;
        ticketPhases: number;
        eventArtists: number;
        albums: number;
        faqs: number;
        partners: number;
    };
    inserted: {
        siteSettings: number;
        artists: number;
        events: number;
        ticketPhases: number;
        eventArtists: number;
        albums: number;
        faqs: number;
        partners: number;
    };
    skippedExisting: {
        siteSettings: number;
        artists: number;
        events: number;
        ticketPhases: number;
        eventArtists: number;
        albums: number;
        faqs: number;
        partners: number;
    };
    diffs: OperationalSeedDiffItem[];
}
export declare function runOperationalSeed(prisma: PrismaClient, options: OperationalSeedOptions): Promise<OperationalSeedSummary>;
//# sourceMappingURL=seed-operational.d.ts.map