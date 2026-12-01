import { db } from "../db/client.js";
import type { PrismaClient } from "../../generated/prisma/index.js";

export type EmailPriority =
  | "verification"
  | "admin_notify"
  | "applicant_confirm"
  | "welcome"
  | "test"
  | "campaign";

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

export function getEmailBudgetConfig(): EmailBudgetConfig {
  const rawLimit = Number.parseInt(process.env.EMAIL_DAILY_LIMIT || "300", 10);
  const rawReserve = Number.parseInt(process.env.EMAIL_TRANSACTIONAL_RESERVE || "100", 10);
  const dailyLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 300;
  const transactionalReserve =
    Number.isFinite(rawReserve) && rawReserve >= 0
      ? Math.min(rawReserve, dailyLimit)
      : Math.min(100, dailyLimit);
  return { dailyLimit, transactionalReserve };
}

export function getHourBucket(date: Date = new Date()): Date {
  const ms = date.getTime();
  const hourMs = 60 * 60 * 1000;
  return new Date(Math.floor(ms / hourMs) * hourMs);
}

export function getRolling24hWindowStart(bucketHour: Date): Date {
  return new Date(bucketHour.getTime() - 23 * 60 * 60 * 1000);
}

export function getEffectiveCapForPriority(
  priority: EmailPriority,
  config: EmailBudgetConfig = getEmailBudgetConfig(),
): number {
  if (priority === "campaign") {
    return Math.max(0, config.dailyLimit - config.transactionalReserve);
  }
  return config.dailyLimit;
}

const BUDGET_ADVISORY_LOCK_KEY = 724001;

export async function getEmailBudgetStatus(
  now: Date = new Date(),
  prismaClient: PrismaClient = db,
): Promise<EmailBudgetStatus> {
  const config = getEmailBudgetConfig();
  const currentBucket = getHourBucket(now);
  const windowStart = getRolling24hWindowStart(currentBucket);

  const agg = await prismaClient.emailHourlyUsage.aggregate({
    where: {
      bucketHour: {
        gte: windowStart,
        lte: currentBucket,
      },
    },
    _sum: { sentCount: true },
  });

  const used24h = agg._sum.sentCount ?? 0;
  const transactionalRemaining = Math.max(0, config.dailyLimit - used24h);
  const campaignCap = Math.max(0, config.dailyLimit - config.transactionalReserve);
  const campaignRemaining = Math.max(0, campaignCap - used24h);

  return {
    used24h,
    dailyLimit: config.dailyLimit,
    transactionalReserve: config.transactionalReserve,
    transactionalRemaining,
    campaignRemaining,
    warning80: used24h >= Math.floor(config.dailyLimit * 0.8),
  };
}

/**
 * Atomically reserves 1 email slot in the rolling 24h budget BEFORE sending.
 * Uses a PostgreSQL transaction-scoped advisory lock so concurrent senders
 * cannot overshoot the cap.
 */
export async function reserveEmailBudget(
  priority: EmailPriority,
  now: Date = new Date(),
  prismaClient: PrismaClient = db,
): Promise<BudgetReservationResult> {
  const config = getEmailBudgetConfig();
  const effectiveCap = getEffectiveCapForPriority(priority, config);
  const bucketHour = getHourBucket(now);
  const windowStart = getRolling24hWindowStart(bucketHour);

  return prismaClient.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BUDGET_ADVISORY_LOCK_KEY})`;

    const agg = await tx.emailHourlyUsage.aggregate({
      where: {
        bucketHour: {
          gte: windowStart,
          lte: bucketHour,
        },
      },
      _sum: { sentCount: true },
    });

    const used24h = agg._sum.sentCount ?? 0;
    if (used24h + 1 > effectiveCap) {
      return {
        allowed: false,
        used24h,
        effectiveCap,
      };
    }

    await tx.emailHourlyUsage.upsert({
      where: { bucketHour },
      update: { sentCount: { increment: 1 } },
      create: { bucketHour, sentCount: 1 },
    });

    return {
      allowed: true,
      bucketHour,
      used24h: used24h + 1,
      effectiveCap,
    };
  });
}

/**
 * Releases a previously reserved slot if sending did not actually occur
 * (SMTP failure, allow-list skip, or unconfigured transport).
 */
export async function releaseEmailBudget(
  bucketHour: Date | undefined,
  prismaClient: PrismaClient = db,
): Promise<void> {
  if (!bucketHour) return;
  await prismaClient.$executeRaw`
    UPDATE "EmailHourlyUsage"
    SET "sentCount" = GREATEST(0, "sentCount" - 1),
        "updatedAt" = NOW()
    WHERE "bucketHour" = ${bucketHour}
  `;
}
