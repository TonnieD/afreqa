"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getEmailBudgetConfig = getEmailBudgetConfig;
exports.getHourBucket = getHourBucket;
exports.getRolling24hWindowStart = getRolling24hWindowStart;
exports.getEffectiveCapForPriority = getEffectiveCapForPriority;
exports.getEmailBudgetStatus = getEmailBudgetStatus;
exports.reserveEmailBudget = reserveEmailBudget;
exports.releaseEmailBudget = releaseEmailBudget;
const client_js_1 = require("../db/client.js");
function getEmailBudgetConfig() {
    const rawLimit = Number.parseInt(process.env.EMAIL_DAILY_LIMIT || "300", 10);
    const rawReserve = Number.parseInt(process.env.EMAIL_TRANSACTIONAL_RESERVE || "100", 10);
    const dailyLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 300;
    const transactionalReserve = Number.isFinite(rawReserve) && rawReserve >= 0
        ? Math.min(rawReserve, dailyLimit)
        : Math.min(100, dailyLimit);
    return { dailyLimit, transactionalReserve };
}
function getHourBucket(date = new Date()) {
    const ms = date.getTime();
    const hourMs = 60 * 60 * 1000;
    return new Date(Math.floor(ms / hourMs) * hourMs);
}
function getRolling24hWindowStart(bucketHour) {
    return new Date(bucketHour.getTime() - 23 * 60 * 60 * 1000);
}
function getEffectiveCapForPriority(priority, config = getEmailBudgetConfig()) {
    if (priority === "campaign") {
        return Math.max(0, config.dailyLimit - config.transactionalReserve);
    }
    return config.dailyLimit;
}
const BUDGET_ADVISORY_LOCK_KEY = 724001;
async function getEmailBudgetStatus(now = new Date(), prismaClient = client_js_1.db) {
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
async function reserveEmailBudget(priority, now = new Date(), prismaClient = client_js_1.db) {
    const config = getEmailBudgetConfig();
    const effectiveCap = getEffectiveCapForPriority(priority, config);
    const bucketHour = getHourBucket(now);
    const windowStart = getRolling24hWindowStart(bucketHour);
    return prismaClient.$transaction(async (tx) => {
        await tx.$executeRaw `SELECT pg_advisory_xact_lock(${BUDGET_ADVISORY_LOCK_KEY})`;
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
async function releaseEmailBudget(bucketHour, prismaClient = client_js_1.db) {
    if (!bucketHour)
        return;
    await prismaClient.$executeRaw `
    UPDATE "EmailHourlyUsage"
    SET "sentCount" = GREATEST(0, "sentCount" - 1),
        "updatedAt" = NOW()
    WHERE "bucketHour" = ${bucketHour}
  `;
}
//# sourceMappingURL=budget.js.map