import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import fs from "node:fs/promises";
import path from "node:path";
import {
  db,
  getActiveSeason,
  getStartedBoss,
  getStorageDriverName,
  getStorageProvider,
  QUEUE_NAMES,
  sendBudgetedEmail,
  processCampaignJob,
  renderVerificationEmail,
  renderWelcomeEmail,
  cleanAbandonedTusUploads,
  logger,
  type VerificationEmailPayload,
  type WelcomeEmailPayload,
  type CampaignEmailPayload,
  type AdminContactEmailPayload,
} from "@afreqa/core";
import { verifyCronSecret } from "@/lib/host-adapter";

export const dynamic = "force-dynamic";

const MAX_BATCH_SIZE = Math.max(
  1,
  Math.min(25, Number.parseInt(process.env.CRON_BATCH_SIZE || "5", 10) || 5),
);
const MAX_RUNTIME_MS = Math.max(
  2000,
  Math.min(25000, Number.parseInt(process.env.CRON_MAX_RUNTIME_MS || "8000", 10) || 8000),
);

async function handleCron(req: NextRequest) {
  const startedAt = Date.now();
  const auth = verifyCronSecret(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const hasTimeLeft = () => Date.now() - startedAt < MAX_RUNTIME_MS;

  const summary = {
    verificationSent: 0,
    welcomeSent: 0,
    campaignSent: 0,
    adminContactSent: 0,
    tusCleaned: 0,
    tempUploadsCleaned: 0,
    rateLimitsCleaned: 0,
    unverifiedCleaned: 0,
    seasonFlippedTo: null as string | null,
    exitedEarly: false,
    timedOut: false,
  };

  // 1. Drain bounded batches from pg-boss queues with runtime cap & early exit
  try {
    const boss = await getStartedBoss();

    const [verifyJobs, welcomeJobs, campaignJobs, adminContactJobs] = await Promise.all([
      boss.fetch<VerificationEmailPayload>(QUEUE_NAMES.EMAIL_VERIFICATION, { batchSize: MAX_BATCH_SIZE }),
      boss.fetch<WelcomeEmailPayload>(QUEUE_NAMES.EMAIL_WELCOME, { batchSize: MAX_BATCH_SIZE }),
      boss.fetch<CampaignEmailPayload>(QUEUE_NAMES.EMAIL_CAMPAIGN, { batchSize: MAX_BATCH_SIZE }),
      boss.fetch<AdminContactEmailPayload>(QUEUE_NAMES.EMAIL_CONTACT_ADMIN, { batchSize: MAX_BATCH_SIZE }),
    ]);

    const totalJobs =
      verifyJobs.length + welcomeJobs.length + campaignJobs.length + adminContactJobs.length;

    if (totalJobs === 0) {
      summary.exitedEarly = true;
    } else {
      for (const job of verifyJobs) {
        if (!hasTimeLeft()) {
          summary.timedOut = true;
          break;
        }
        try {
          const { email, firstName, verifyUrl, tokenExpiresHours } = job.data;
          const html = renderVerificationEmail({
            recipientName: firstName,
            verifyUrl,
            tokenExpiresHours,
          });
          const res = await sendBudgetedEmail(
            {
              to: email,
              subject: "Confirm your Afreqa Frequency [Verification Required]",
              html,
            },
            "verification",
          );
          if (res.status === "sent" || res.status === "skipped_allowlist") {
            await boss.complete(QUEUE_NAMES.EMAIL_VERIFICATION, job.id);
            if (res.status === "sent") summary.verificationSent++;
          } else {
            await boss.fail(QUEUE_NAMES.EMAIL_VERIFICATION, job.id, { reason: res.status });
          }
        } catch (err) {
          await boss.fail(QUEUE_NAMES.EMAIL_VERIFICATION, job.id, { error: String(err) });
        }
      }

      for (const job of welcomeJobs) {
        if (!hasTimeLeft()) {
          summary.timedOut = true;
          break;
        }
        try {
          const { email, firstName, whatsappCommunityUrl, vcardUrl } = job.data;
          const html = renderWelcomeEmail({
            recipientName: firstName,
            whatsappCommunityUrl,
            vcardUrl,
          });
          const res = await sendBudgetedEmail(
            {
              to: email,
              subject: "Welcome to Afreqa Nairobi — Your Frequency is Verified",
              html,
            },
            "welcome",
          );
          if (res.status === "sent" || res.status === "skipped_allowlist") {
            await boss.complete(QUEUE_NAMES.EMAIL_WELCOME, job.id);
            if (res.status === "sent") summary.welcomeSent++;
          } else {
            await boss.fail(QUEUE_NAMES.EMAIL_WELCOME, job.id, { reason: res.status });
          }
        } catch (err) {
          await boss.fail(QUEUE_NAMES.EMAIL_WELCOME, job.id, { error: String(err) });
        }
      }

      for (const job of campaignJobs) {
        if (!hasTimeLeft()) {
          summary.timedOut = true;
          break;
        }
        try {
          const jobRes = await processCampaignJob(job.data);
          if (jobRes.outcome === "budget_exceeded" || jobRes.outcome === "unconfigured") {
            await boss.fail(QUEUE_NAMES.EMAIL_CAMPAIGN, job.id, { reason: jobRes.outcome });
          } else {
            await boss.complete(QUEUE_NAMES.EMAIL_CAMPAIGN, job.id);
            if (jobRes.outcome === "sent") summary.campaignSent++;
          }
        } catch (err) {
          await boss.fail(QUEUE_NAMES.EMAIL_CAMPAIGN, job.id, { error: String(err) });
        }
      }

      for (const job of adminContactJobs) {
        if (!hasTimeLeft()) {
          summary.timedOut = true;
          break;
        }
        try {
          const res = await sendBudgetedEmail(
            {
              to: job.data.to,
              subject: job.data.subject,
              html: job.data.html,
            },
            "admin_notify",
          );
          if (res.status === "sent" || res.status === "skipped_allowlist") {
            await boss.complete(QUEUE_NAMES.EMAIL_CONTACT_ADMIN, job.id);
            if (res.status === "sent") summary.adminContactSent++;
          } else {
            await boss.fail(QUEUE_NAMES.EMAIL_CONTACT_ADMIN, job.id, { reason: res.status });
          }
        } catch (err) {
          await boss.fail(QUEUE_NAMES.EMAIL_CONTACT_ADMIN, job.id, { error: String(err) });
        }
      }
    }
  } catch (err) {
    logger.error("Cron queue drain encountered an error", err);
  }

  // 2. Cleanup expired rate limits & stale unverified subscribers (only if runtime budget remains)
  if (hasTimeLeft()) {
    if (process.env.VIDEO_UPLOAD_ENABLED === "true") {
      try {
        summary.tusCleaned = await cleanAbandonedTusUploads();
      } catch (err) {
        logger.warn("Tus cleanup skipped in cron", { error: String(err) });
      }
    }

    try {
      const nowMs = Date.now();
      const cutoffDate = new Date(nowMs - 2 * 60 * 60 * 1000);
      const oneDayMs = 24 * 60 * 60 * 1000;

      // Run orphan blob cleanup at most once every 24h without calling list()
      const lastCleanupSetting = await db.siteSetting.findUnique({
        where: { key: "cron.lastTempCleanupAt" },
      });
      const lastCleanupMs = lastCleanupSetting ? Number(lastCleanupSetting.value) || 0 : 0;

      // Daily contact/partner/vendor digest when contact.adminNotifyMode === 'daily-digest'
      const [notifyModeSetting, lastDigestSetting] = await Promise.all([
        db.siteSetting.findUnique({ where: { key: "contact.adminNotifyMode" } }),
        db.siteSetting.findUnique({ where: { key: "contact.lastDigestAt" } }),
      ]);
      if (notifyModeSetting?.value === "daily-digest") {
        const lastDigestMs = lastDigestSetting ? Number(lastDigestSetting.value) || 0 : 0;
        if (nowMs - lastDigestMs >= oneDayMs) {
          const since = lastDigestMs > 0 ? new Date(lastDigestMs) : new Date(nowMs - oneDayMs);
          const unread = await db.contactMessage.findMany({
            where: { isRead: false, createdAt: { gte: since } },
            orderBy: { createdAt: "desc" },
            take: 25,
            select: { name: true, email: true, topic: true, createdAt: true },
          });
          if (unread.length > 0) {
            const adminRecipient =
              process.env.ADMIN_NOTIFY_EMAIL ||
              process.env.ADMIN_NOTIFICATION_EMAIL ||
              process.env.SEED_ADMIN_EMAIL ||
              "hello@afreqa.com";
            const listHtml = unread
              .map(
                (m) =>
                  `<li><strong>[${m.topic}]</strong> ${m.name} (${m.email}) — ${m.createdAt.toISOString()}</li>`,
              )
              .join("");
            const digestRes = await sendBudgetedEmail(
              {
                to: adminRecipient,
                subject: `[AFREQA DIGEST] ${unread.length} unread inquiry/application(s)`,
                html: `<p>Daily summary of unread inquiries:</p><ul>${listHtml}</ul>`,
              },
              "admin_notify",
            );
            if (digestRes.status === "sent") {
              summary.adminContactSent++;
              await db.siteSetting.upsert({
                where: { key: "contact.lastDigestAt" },
                create: { key: "contact.lastDigestAt", value: String(nowMs) },
                update: { value: String(nowMs) },
              });
            }
          }
        }
      }

      if (nowMs - lastCleanupMs >= oneDayMs) {
        const stalePending = await db.pendingUpload.findMany({
          where: { createdAt: { lt: cutoffDate } },
          take: 50,
        });

        if (stalePending.length > 0) {
          const storage = getStorageProvider();
          for (const item of stalePending) {
            try {
              await storage.delete(item.key);
              summary.tempUploadsCleaned++;
            } catch (delErr) {
              logger.warn("Failed to delete stale PendingUpload blob by key", {
                key: item.key,
                error: String(delErr),
              });
            }
          }
          await db.pendingUpload.deleteMany({
            where: { id: { in: stalePending.map((s) => s.id) } },
          });
        }

        if (getStorageDriverName() === "local") {
          const tempDir = path.resolve(process.env.STORAGE_UPLOAD_DIR || "./uploads", "temp", "originals");
          try {
            const entries = await fs.readdir(tempDir, { withFileTypes: true });
            for (const entry of entries) {
              if (!entry.isFile()) continue;
              const fullPath = path.join(tempDir, entry.name);
              const stat = await fs.stat(fullPath);
              if (stat.mtimeMs < cutoffDate.getTime()) {
                await fs.unlink(fullPath);
                summary.tempUploadsCleaned++;
              }
            }
          } catch {
            // Directory may not exist yet
          }
        }

        await db.siteSetting.upsert({
          where: { key: "cron.lastTempCleanupAt" },
          create: { key: "cron.lastTempCleanupAt", value: String(nowMs) },
          update: { value: String(nowMs) },
        });
      }
    } catch (err) {
      logger.warn("Temp upload cleanup failed in cron", { error: String(err) });
    }

    try {
      const now = new Date();
      const rateRes = await db.rateLimitEntry.deleteMany({
        where: { resetAt: { lt: now } },
      });
      summary.rateLimitsCleaned = rateRes.count;

      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const subRes = await db.subscriber.deleteMany({
        where: {
          emailStatus: "UNVERIFIED",
          createdAt: { lt: sevenDaysAgo },
        },
      });
      summary.unverifiedCleaned = subRes.count;
    } catch (err) {
      logger.error("Database cleanup failed in cron", err);
    }

    // 4. Production-only seasonal theme boundary flip detection (never write in preview/dev)
    if (process.env.VERCEL_ENV === "production") {
      try {
        const themeRows = await db.siteSetting.findMany({
          where: {
            key: {
              in: [
                "theme.mode",
                "theme.season",
                "theme.startsAt",
                "theme.endsAt",
                "theme.lastActiveSeason",
              ],
            },
          },
          select: { key: true, value: true },
        });
        const themeMap = new Map(themeRows.map((r) => [r.key, r.value]));
        const currentSeason =
          getActiveSeason(
            new Date(),
            {
              mode: themeMap.get("theme.mode"),
              season: themeMap.get("theme.season"),
              startsAt: themeMap.get("theme.startsAt"),
              endsAt: themeMap.get("theme.endsAt"),
            },
            process.env,
          ) ?? "";
        const previousSeason = themeMap.get("theme.lastActiveSeason") ?? "";

        if (currentSeason !== previousSeason) {
          await db.siteSetting.upsert({
            where: { key: "theme.lastActiveSeason" },
            update: { value: currentSeason },
            create: {
              key: "theme.lastActiveSeason",
              value: currentSeason,
              description: "Last active season observed by cron for ISR revalidation",
            },
          });
          revalidatePath("/", "layout");
          summary.seasonFlippedTo = currentSeason || "none";
        }
      } catch (err) {
        logger.warn("Seasonal theme boundary check failed in cron", { error: String(err) });
      }
    }
  }

  return NextResponse.json({ ok: true, durationMs: Date.now() - startedAt, summary });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
