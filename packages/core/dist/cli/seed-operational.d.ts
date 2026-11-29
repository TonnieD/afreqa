import { PrismaClient } from "../../generated/prisma/index.js";
export interface OperationalSeedOptions {
    dryRun: boolean;
    confirm: boolean;
    hustleSasaUrl?: string;
}
export interface OperationalSeedSummary {
    dryRun: boolean;
    counts: {
        siteSettings: number;
        artists: number;
        events: number;
        ticketPhases: number;
        eventArtists: number;
        faqs: number;
        partners: number;
    };
}
export declare function runOperationalSeed(prisma: PrismaClient, options: OperationalSeedOptions): Promise<OperationalSeedSummary>;
//# sourceMappingURL=seed-operational.d.ts.map