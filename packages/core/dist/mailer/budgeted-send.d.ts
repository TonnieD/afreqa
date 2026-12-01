import type { PrismaClient } from "../../generated/prisma/index.js";
import { type SendEmailOptions } from "./transport.js";
import { type EmailPriority } from "./budget.js";
export type BudgetedEmailOutcomeStatus = "sent" | "skipped_allowlist" | "unconfigured" | "budget_exceeded" | "failed";
export interface BudgetedEmailResult {
    status: BudgetedEmailOutcomeStatus;
    messageId?: string;
    error?: string;
}
export declare function sendBudgetedEmail(options: SendEmailOptions, priority: EmailPriority, prismaClient?: PrismaClient, now?: Date): Promise<BudgetedEmailResult>;
//# sourceMappingURL=budgeted-send.d.ts.map