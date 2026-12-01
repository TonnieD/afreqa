import { describe, it, expect, vi } from "vitest";
import { isEmailAllowed } from "../mailer/transport.js";
import { getEffectiveCapForPriority, reserveEmailBudget } from "../mailer/budget.js";
import { processCampaignJob } from "../mailer/campaign-processor.js";

describe("Email allow-list & budget helpers", () => {
  it("parses EMAIL_ALLOWLIST trimmed and case-insensitively", () => {
    expect(isEmailAllowed("  Tonnie@AFREQA.COM ", " ops@afreqa.com , tonnie@afreqa.com ")).toBe(true);
    expect(isEmailAllowed("other@afreqa.com", "ops@afreqa.com")).toBe(false);
    expect(isEmailAllowed("anyone@example.com", "")).toBe(true);
  });

  it("reserves transactional headroom separately from campaign headroom", () => {
    const cfg = { dailyLimit: 300, transactionalReserve: 100 };
    expect(getEffectiveCapForPriority("verification", cfg)).toBe(300);
    expect(getEffectiveCapForPriority("admin_notify", cfg)).toBe(300);
    expect(getEffectiveCapForPriority("campaign", cfg)).toBe(200);
  });

  it("prevents concurrent senders near the limit from exceeding the cap", async () => {
    let currentUsage = 299;
    let lockChain = Promise.resolve();

    const fakePrisma = {
      $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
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
    } as unknown as Parameters<typeof reserveEmailBudget>[2];

    const [r1, r2] = await Promise.all([
      reserveEmailBudget("verification", new Date("2026-12-01T12:00:00Z"), fakePrisma),
      reserveEmailBudget("verification", new Date("2026-12-01T12:00:00Z"), fakePrisma),
    ]);

    expect([r1.allowed, r2.allowed].filter(Boolean)).toHaveLength(1);
    expect(currentUsage).toBe(300);
  });
});

describe("Campaign processor idempotency, leases, counters & completion", () => {
  it("claims a recipient once across overlapping runs and completes campaign", async () => {
    let recipientStatus = "QUEUED";
    let claimedAt: Date | null = null;
    let sentCount = 0;
    let campaignStatus = "SENDING";

    const fakePrisma = {
      campaignRecipient: {
        updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          if (where.OR) {
            const leaseCutoff = (where.OR as Array<{ status: string; claimedAt?: { lt: Date } }>)[1]?.claimedAt?.lt;
            const canClaim =
              recipientStatus === "QUEUED" ||
              (recipientStatus === "SENDING" && claimedAt && leaseCutoff && claimedAt < leaseCutoff);
            if (!canClaim) return { count: 0 };
          } else if (where.status && recipientStatus !== where.status) {
            return { count: 0 };
          }
          recipientStatus = data.status as string;
          claimedAt = (data.claimedAt as Date | null) ?? null;
          return { count: 1 };
        }),
        count: vi.fn(async ({ where }: { where: { status: string } }) =>
          where.status === recipientStatus ? 1 : 0,
        ),
      },
      subscriber: {
        findUnique: vi.fn(async () => ({ emailStatus: "ACTIVE" })),
      },
      campaign: {
        update: vi.fn(async ({ data }: { data: { sentCount?: { increment: number } } }) => {
          if (data.sentCount?.increment) sentCount += data.sentCount.increment;
          return {};
        }),
        findUnique: vi.fn(async () => ({ id: "c1", status: campaignStatus, totalRecipients: 1 })),
        updateMany: vi.fn(async ({ data }: { data: { status: string } }) => {
          campaignStatus = data.status;
          return { count: 1 };
        }),
      },
    } as unknown as Parameters<typeof processCampaignJob>[1];

    const sender = vi.fn(async () => ({ status: "sent" as const, messageId: "m1" }));
    const payload = {
      campaignId: "c1",
      subscriberId: "s1",
      email: "user@example.com",
      subject: "Hello",
      html: "<p>Hi</p>",
    };

    const [a, b] = await Promise.all([
      processCampaignJob(payload, fakePrisma, new Date("2026-12-01T12:00:00Z"), sender),
      processCampaignJob(payload, fakePrisma, new Date("2026-12-01T12:00:01Z"), sender),
    ]);

    expect([a.outcome, b.outcome].sort()).toEqual(["already_claimed", "sent"]);
    expect(sender).toHaveBeenCalledTimes(1);
    expect(sentCount).toBe(1);
    expect(campaignStatus).toBe("SENT");
  });

  it("reclaims a crashed SENDING recipient after the 10-minute lease timeout and records SKIPPED", async () => {
    let recipientStatus = "SENDING";
    let claimedAt: Date | null = new Date("2026-12-01T11:45:00Z"); // 15m ago (stale)
    let skippedCount = 0;
    let campaignStatus = "SENDING";

    const fakePrisma = {
      campaignRecipient: {
        updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          if (where.OR) {
            const leaseCutoff = (where.OR as Array<{ status: string; claimedAt?: { lt: Date } }>)[1]?.claimedAt?.lt;
            const canClaim =
              recipientStatus === "QUEUED" ||
              (recipientStatus === "SENDING" && claimedAt && leaseCutoff && claimedAt < leaseCutoff);
            if (!canClaim) return { count: 0 };
          }
          recipientStatus = data.status as string;
          claimedAt = (data.claimedAt as Date | null) ?? null;
          return { count: 1 };
        }),
        count: vi.fn(async ({ where }: { where: { status: string } }) =>
          where.status === recipientStatus ? 1 : 0,
        ),
      },
      subscriber: {
        findUnique: vi.fn(async () => ({ emailStatus: "ACTIVE" })),
      },
      campaign: {
        update: vi.fn(async ({ data }: { data: { skippedCount?: { increment: number } } }) => {
          if (data.skippedCount?.increment) skippedCount += data.skippedCount.increment;
          return {};
        }),
        findUnique: vi.fn(async () => ({ id: "c1", status: campaignStatus, totalRecipients: 1 })),
        updateMany: vi.fn(async ({ data }: { data: { status: string } }) => {
          campaignStatus = data.status;
          return { count: 1 };
        }),
      },
    } as unknown as Parameters<typeof processCampaignJob>[1];

    const sender = vi.fn(async () => ({ status: "skipped_allowlist" as const }));
    const res = await processCampaignJob(
      { campaignId: "c1", subscriberId: "s1", email: "blocked@example.com", subject: "Hi", html: "<p>Hi</p>" },
      fakePrisma,
      new Date("2026-12-01T12:00:00Z"),
      sender,
    );

    expect(res.outcome).toBe("skipped_allowlist");
    expect(skippedCount).toBe(1);
    expect(campaignStatus).toBe("SENT");
  });
});
