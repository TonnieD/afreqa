import { db } from "../db/client.js";
import type { PrismaClient } from "../../generated/prisma/index.js";
import type { CampaignEmailPayload } from "../queue/jobs.js";
import { sendBudgetedEmail } from "./budgeted-send.js";

export const CAMPAIGN_LEASE_MS = 10 * 60 * 1000;

export type CampaignJobOutcome =
  | "sent"
  | "skipped_allowlist"
  | "skipped_unsubscribed"
  | "budget_exceeded"
  | "unconfigured"
  | "failed"
  | "already_claimed";

export interface CampaignJobResult {
  outcome: CampaignJobOutcome;
  error?: string;
}

export function buildCampaignUnsubscribeUrl(email: string): string {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://afreqa.com").replace(/\/+$/, "");
  return `${baseUrl}/unsubscribe?email=${encodeURIComponent(email)}`;
}

export function appendUnsubscribeFooter(html: string, unsubscribeUrl: string): string {
  if (html.includes("/unsubscribe")) {
    return html;
  }
  return `${html}
<hr style="margin:32px 0;border:none;border-top:1px solid #27272a;" />
<p style="font-family:sans-serif;font-size:12px;color:#71717a;text-align:center;">
  You are receiving this email because you subscribed to Afreqa Nairobi updates.<br/>
  <a href="${unsubscribeUrl}" style="color:#ec4899;text-decoration:underline;">Unsubscribe from future emails</a>
</p>`;
}

export async function finalizeCampaignIfComplete(
  campaignId: string,
  prismaClient: PrismaClient = db,
  now: Date = new Date(),
): Promise<void> {
  const campaign = await prismaClient.campaign.findUnique({
    where: { id: campaignId },
    select: { id: true, status: true, totalRecipients: true },
  });
  if (!campaign || campaign.status !== "SENDING") return;

  const [sentCount, failedCount, skippedCount] = await Promise.all([
    prismaClient.campaignRecipient.count({ where: { campaignId, status: "SENT" } }),
    prismaClient.campaignRecipient.count({ where: { campaignId, status: "FAILED" } }),
    prismaClient.campaignRecipient.count({ where: { campaignId, status: "SKIPPED" } }),
  ]);

  const doneCount = sentCount + failedCount + skippedCount;
  if (doneCount < campaign.totalRecipients) {
    return;
  }

  const finalStatus =
    sentCount === 0 && skippedCount === 0 && failedCount > 0 ? "FAILED" : "SENT";

  await prismaClient.campaign.updateMany({
    where: { id: campaignId, status: "SENDING" },
    data: {
      status: finalStatus,
      sentCount,
      failedCount,
      skippedCount,
      sentAt: now,
    },
  });
}

/**
 * Shared idempotent campaign recipient processor used by both `/api/internal/cron`
 * and `worker/src/index.ts`. Uses a 10-minute lease claim on `CampaignRecipient`
 * so overlapping runs never double-send and crashed runs recover automatically.
 */
export async function processCampaignJob(
  payload: CampaignEmailPayload,
  prismaClient: PrismaClient = db,
  now: Date = new Date(),
  sender: typeof sendBudgetedEmail = sendBudgetedEmail,
): Promise<CampaignJobResult> {
  const { campaignId, subscriberId, email, subject, html } = payload;
  const leaseCutoff = new Date(now.getTime() - CAMPAIGN_LEASE_MS);

  const claimed = await prismaClient.campaignRecipient.updateMany({
    where: {
      campaignId,
      subscriberId,
      OR: [
        { status: "QUEUED" },
        { status: "SENDING", claimedAt: { lt: leaseCutoff } },
      ],
    },
    data: {
      status: "SENDING",
      claimedAt: now,
      error: null,
    },
  });

  if (claimed.count === 0) {
    return { outcome: "already_claimed" };
  }

  const subscriber = await prismaClient.subscriber.findUnique({
    where: { id: subscriberId },
    select: { emailStatus: true },
  });

  if (!subscriber || subscriber.emailStatus !== "ACTIVE") {
    await prismaClient.campaignRecipient.updateMany({
      where: { campaignId, subscriberId, status: "SENDING" },
      data: { status: "SKIPPED", claimedAt: null, error: "subscriber_not_active" },
    });
    await prismaClient.campaign.update({
      where: { id: campaignId },
      data: { skippedCount: { increment: 1 } },
    });
    await finalizeCampaignIfComplete(campaignId, prismaClient, now);
    return { outcome: "skipped_unsubscribed" };
  }

  const unsubscribeUrl = buildCampaignUnsubscribeUrl(email);
  const fullHtml = appendUnsubscribeFooter(html, unsubscribeUrl);

  const result = await sender(
    {
      to: email,
      subject,
      html: fullHtml,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    },
    "campaign",
    prismaClient,
    now,
  );

  if (result.status === "budget_exceeded" || result.status === "unconfigured") {
    await prismaClient.campaignRecipient.updateMany({
      where: { campaignId, subscriberId, status: "SENDING" },
      data: {
        status: "QUEUED",
        claimedAt: null,
        error: result.status,
      },
    });
    return { outcome: result.status };
  }

  if (result.status === "skipped_allowlist") {
    await prismaClient.campaignRecipient.updateMany({
      where: { campaignId, subscriberId, status: "SENDING" },
      data: {
        status: "SKIPPED",
        claimedAt: null,
        error: "allowlist_blocked",
      },
    });
    await prismaClient.campaign.update({
      where: { id: campaignId },
      data: { skippedCount: { increment: 1 } },
    });
    await finalizeCampaignIfComplete(campaignId, prismaClient, now);
    return { outcome: "skipped_allowlist" };
  }

  if (result.status === "sent") {
    await prismaClient.campaignRecipient.updateMany({
      where: { campaignId, subscriberId, status: "SENDING" },
      data: {
        status: "SENT",
        claimedAt: null,
        sentAt: now,
        error: null,
      },
    });
    await prismaClient.campaign.update({
      where: { id: campaignId },
      data: { sentCount: { increment: 1 } },
    });
    await finalizeCampaignIfComplete(campaignId, prismaClient, now);
    return { outcome: "sent" };
  }

  await prismaClient.campaignRecipient.updateMany({
    where: { campaignId, subscriberId, status: "SENDING" },
    data: {
      status: "FAILED",
      claimedAt: null,
      error: result.error || "smtp_error",
    },
  });
  await prismaClient.campaign.update({
    where: { id: campaignId },
    data: { failedCount: { increment: 1 } },
  });
  await finalizeCampaignIfComplete(campaignId, prismaClient, now);
  return { outcome: "failed", error: result.error };
}
