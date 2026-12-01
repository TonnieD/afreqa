import { db } from "../db/client.js";
import type { PrismaClient } from "../../generated/prisma/index.js";
import {
  isEmailAllowed,
  isEmailConfigured,
  sendEmail,
  type SendEmailOptions,
} from "./transport.js";
import {
  releaseEmailBudget,
  reserveEmailBudget,
  type EmailPriority,
} from "./budget.js";

export type BudgetedEmailOutcomeStatus =
  | "sent"
  | "skipped_allowlist"
  | "unconfigured"
  | "budget_exceeded"
  | "failed";

export interface BudgetedEmailResult {
  status: BudgetedEmailOutcomeStatus;
  messageId?: string;
  error?: string;
}

export async function sendBudgetedEmail(
  options: SendEmailOptions,
  priority: EmailPriority,
  prismaClient: PrismaClient = db,
  now: Date = new Date(),
): Promise<BudgetedEmailResult> {
  if (!isEmailAllowed(options.to)) {
    return { status: "skipped_allowlist", messageId: "skipped-allowlist" };
  }

  if (!isEmailConfigured()) {
    return { status: "unconfigured" };
  }

  const reservation = await reserveEmailBudget(priority, now, prismaClient);
  if (!reservation.allowed) {
    return { status: "budget_exceeded" };
  }

  try {
    const res = await sendEmail(options);
    if (res.status === "skipped_allowlist") {
      await releaseEmailBudget(reservation.bucketHour, prismaClient).catch(() => {});
      return { status: "skipped_allowlist", messageId: res.messageId };
    }
    if (res.status === "unconfigured") {
      await releaseEmailBudget(reservation.bucketHour, prismaClient).catch(() => {});
      return { status: "unconfigured" };
    }
    return { status: "sent", messageId: res.messageId };
  } catch (err) {
    await releaseEmailBudget(reservation.bucketHour, prismaClient).catch(() => {});
    return {
      status: "failed",
      error: err instanceof Error ? err.message : "smtp_error",
    };
  }
}
