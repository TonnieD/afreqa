import type { PrismaClient } from "../../generated/prisma/index.js";
import type { CampaignEmailPayload } from "../queue/jobs.js";
import { sendBudgetedEmail } from "./budgeted-send.js";
export declare const CAMPAIGN_LEASE_MS: number;
export type CampaignJobOutcome = "sent" | "skipped_allowlist" | "skipped_unsubscribed" | "budget_exceeded" | "unconfigured" | "failed" | "already_claimed";
export interface CampaignJobResult {
    outcome: CampaignJobOutcome;
    error?: string;
}
export declare function buildCampaignUnsubscribeUrl(email: string): string;
export declare function appendUnsubscribeFooter(html: string, unsubscribeUrl: string): string;
export declare function finalizeCampaignIfComplete(campaignId: string, prismaClient?: PrismaClient, now?: Date): Promise<void>;
/**
 * Shared idempotent campaign recipient processor used by both `/api/internal/cron`
 * and `worker/src/index.ts`. Uses a 10-minute lease claim on `CampaignRecipient`
 * so overlapping runs never double-send and crashed runs recover automatically.
 */
export declare function processCampaignJob(payload: CampaignEmailPayload, prismaClient?: PrismaClient, now?: Date, sender?: typeof sendBudgetedEmail): Promise<CampaignJobResult>;
//# sourceMappingURL=campaign-processor.d.ts.map