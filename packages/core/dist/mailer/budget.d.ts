import type { PrismaClient } from "../../generated/prisma/index.js";
export type EmailPriority = "verification" | "admin_notify" | "applicant_confirm" | "welcome" | "test" | "campaign";
export interface EmailBudgetConfig {
    dailyLimit: number;
    transactionalReserve: number;
}
export interface EmailBudgetStatus {
    used24h: number;
    dailyLimit: number;
    transactionalReserve: number;
    transactionalRemaining: number;
    campaignRemaining: number;
    warning80: boolean;
}
export interface BudgetReservationResult {
    allowed: boolean;
    bucketHour?: Date;
    used24h: number;
    effectiveCap: number;
}
export declare function getEmailBudgetConfig(): EmailBudgetConfig;
export declare function getHourBucket(date?: Date): Date;
export declare function getRolling24hWindowStart(bucketHour: Date): Date;
export declare function getEffectiveCapForPriority(priority: EmailPriority, config?: EmailBudgetConfig): number;
export declare function getEmailBudgetStatus(now?: Date, prismaClient?: PrismaClient): Promise<EmailBudgetStatus>;
/**
 * Atomically reserves 1 email slot in the rolling 24h budget BEFORE sending.
 * Uses a PostgreSQL transaction-scoped advisory lock so concurrent senders
 * cannot overshoot the cap.
 */
export declare function reserveEmailBudget(priority: EmailPriority, now?: Date, prismaClient?: PrismaClient): Promise<BudgetReservationResult>;
/**
 * Releases a previously reserved slot if sending did not actually occur
 * (SMTP failure, allow-list skip, or unconfigured transport).
 */
export declare function releaseEmailBudget(bucketHour: Date | undefined, prismaClient?: PrismaClient): Promise<void>;
//# sourceMappingURL=budget.d.ts.map