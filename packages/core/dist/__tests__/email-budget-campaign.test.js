"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const transport_js_1 = require("../mailer/transport.js");
const budget_js_1 = require("../mailer/budget.js");
const campaign_processor_js_1 = require("../mailer/campaign-processor.js");
(0, vitest_1.describe)("Email allow-list & budget helpers", () => {
    (0, vitest_1.it)("parses EMAIL_ALLOWLIST trimmed and case-insensitively", () => {
        (0, vitest_1.expect)((0, transport_js_1.isEmailAllowed)("  Tonnie@AFREQA.COM ", " ops@afreqa.com , tonnie@afreqa.com ")).toBe(true);
        (0, vitest_1.expect)((0, transport_js_1.isEmailAllowed)("other@afreqa.com", "ops@afreqa.com")).toBe(false);
        (0, vitest_1.expect)((0, transport_js_1.isEmailAllowed)("anyone@example.com", "")).toBe(true);
    });
    (0, vitest_1.it)("reserves transactional headroom separately from campaign headroom", () => {
        const cfg = { dailyLimit: 300, transactionalReserve: 100 };
        (0, vitest_1.expect)((0, budget_js_1.getEffectiveCapForPriority)("verification", cfg)).toBe(300);
        (0, vitest_1.expect)((0, budget_js_1.getEffectiveCapForPriority)("admin_notify", cfg)).toBe(300);
        (0, vitest_1.expect)((0, budget_js_1.getEffectiveCapForPriority)("campaign", cfg)).toBe(200);
    });
    (0, vitest_1.it)("prevents concurrent senders near the limit from exceeding the cap", async () => {
        let currentUsage = 299;
        let lockChain = Promise.resolve();
        const fakePrisma = {
            $transaction: async (fn) => {
                const run = lockChain.then(async () => {
                    const tx = {
                        $executeRaw: async () => 1,
                        emailHourlyUsage: {
                            aggregate: async () => ({ _sum: { sentCount: currentUsage } }),
                            upsert: async () => {
                                currentUsage += 1;
                                return { bucketHour: new Date(), sentCount: currentUsage };
                            },
                        },
                    };
                    return fn(tx);
                });
                lockChain = run.then(() => undefined, () => undefined);
                return run;
            },
        };
        const [r1, r2] = await Promise.all([
            (0, budget_js_1.reserveEmailBudget)("verification", new Date("2026-12-01T12:00:00Z"), fakePrisma),
            (0, budget_js_1.reserveEmailBudget)("verification", new Date("2026-12-01T12:00:00Z"), fakePrisma),
        ]);
        (0, vitest_1.expect)([r1.allowed, r2.allowed].filter(Boolean)).toHaveLength(1);
        (0, vitest_1.expect)(currentUsage).toBe(300);
    });
});
(0, vitest_1.describe)("Campaign processor idempotency, leases, counters & completion", () => {
    (0, vitest_1.it)("claims a recipient once across overlapping runs and completes campaign", async () => {
        let recipientStatus = "QUEUED";
        let claimedAt = null;
        let sentCount = 0;
        let campaignStatus = "SENDING";
        const fakePrisma = {
            campaignRecipient: {
                updateMany: vitest_1.vi.fn(async ({ where, data }) => {
                    if (where.OR) {
                        const leaseCutoff = where.OR[1]?.claimedAt?.lt;
                        const canClaim = recipientStatus === "QUEUED" ||
                            (recipientStatus === "SENDING" && claimedAt && leaseCutoff && claimedAt < leaseCutoff);
                        if (!canClaim)
                            return { count: 0 };
                    }
                    else if (where.status && recipientStatus !== where.status) {
                        return { count: 0 };
                    }
                    recipientStatus = data.status;
                    claimedAt = data.claimedAt ?? null;
                    return { count: 1 };
                }),
                count: vitest_1.vi.fn(async ({ where }) => where.status === recipientStatus ? 1 : 0),
            },
            subscriber: {
                findUnique: vitest_1.vi.fn(async () => ({ emailStatus: "ACTIVE" })),
            },
            campaign: {
                update: vitest_1.vi.fn(async ({ data }) => {
                    if (data.sentCount?.increment)
                        sentCount += data.sentCount.increment;
                    return {};
                }),
                findUnique: vitest_1.vi.fn(async () => ({ id: "c1", status: campaignStatus, totalRecipients: 1 })),
                updateMany: vitest_1.vi.fn(async ({ data }) => {
                    campaignStatus = data.status;
                    return { count: 1 };
                }),
            },
        };
        const sender = vitest_1.vi.fn(async () => ({ status: "sent", messageId: "m1" }));
        const payload = {
            campaignId: "c1",
            subscriberId: "s1",
            email: "user@example.com",
            subject: "Hello",
            html: "<p>Hi</p>",
        };
        const [a, b] = await Promise.all([
            (0, campaign_processor_js_1.processCampaignJob)(payload, fakePrisma, new Date("2026-12-01T12:00:00Z"), sender),
            (0, campaign_processor_js_1.processCampaignJob)(payload, fakePrisma, new Date("2026-12-01T12:00:01Z"), sender),
        ]);
        (0, vitest_1.expect)([a.outcome, b.outcome].sort()).toEqual(["already_claimed", "sent"]);
        (0, vitest_1.expect)(sender).toHaveBeenCalledTimes(1);
        (0, vitest_1.expect)(sentCount).toBe(1);
        (0, vitest_1.expect)(campaignStatus).toBe("SENT");
    });
    (0, vitest_1.it)("reclaims a crashed SENDING recipient after the 10-minute lease timeout and records SKIPPED", async () => {
        let recipientStatus = "SENDING";
        let claimedAt = new Date("2026-12-01T11:45:00Z"); // 15m ago (stale)
        let skippedCount = 0;
        let campaignStatus = "SENDING";
        const fakePrisma = {
            campaignRecipient: {
                updateMany: vitest_1.vi.fn(async ({ where, data }) => {
                    if (where.OR) {
                        const leaseCutoff = where.OR[1]?.claimedAt?.lt;
                        const canClaim = recipientStatus === "QUEUED" ||
                            (recipientStatus === "SENDING" && claimedAt && leaseCutoff && claimedAt < leaseCutoff);
                        if (!canClaim)
                            return { count: 0 };
                    }
                    recipientStatus = data.status;
                    claimedAt = data.claimedAt ?? null;
                    return { count: 1 };
                }),
                count: vitest_1.vi.fn(async ({ where }) => where.status === recipientStatus ? 1 : 0),
            },
            subscriber: {
                findUnique: vitest_1.vi.fn(async () => ({ emailStatus: "ACTIVE" })),
            },
            campaign: {
                update: vitest_1.vi.fn(async ({ data }) => {
                    if (data.skippedCount?.increment)
                        skippedCount += data.skippedCount.increment;
                    return {};
                }),
                findUnique: vitest_1.vi.fn(async () => ({ id: "c1", status: campaignStatus, totalRecipients: 1 })),
                updateMany: vitest_1.vi.fn(async ({ data }) => {
                    campaignStatus = data.status;
                    return { count: 1 };
                }),
            },
        };
        const sender = vitest_1.vi.fn(async () => ({ status: "skipped_allowlist" }));
        const res = await (0, campaign_processor_js_1.processCampaignJob)({ campaignId: "c1", subscriberId: "s1", email: "blocked@example.com", subject: "Hi", html: "<p>Hi</p>" }, fakePrisma, new Date("2026-12-01T12:00:00Z"), sender);
        (0, vitest_1.expect)(res.outcome).toBe("skipped_allowlist");
        (0, vitest_1.expect)(skippedCount).toBe(1);
        (0, vitest_1.expect)(campaignStatus).toBe("SENT");
    });
});
//# sourceMappingURL=email-budget-campaign.test.js.map