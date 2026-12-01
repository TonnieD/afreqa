import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import { runAfterResponse } from "@/lib/host-adapter";
import {
  db,
  recordAuditLog,
  hasPermission,
  enqueueCampaignEmail,
  getEmailBudgetStatus,
  processCampaignJob,
} from "@afreqa/core";

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user.role, "campaigns:manage")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const campaigns = await db.campaign.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { recipients: true } },
    },
  });

  return NextResponse.json(campaigns);
}

export async function POST(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;
  const user = await getSessionUser();
  if (!user || !hasPermission(user.role, "campaigns:manage")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, subject, previewText, contentHtml, segmentInterests } = body;

    if (!title || !subject || !contentHtml) {
      return NextResponse.json(
        { error: "Campaign title, subject, and HTML content are required." },
        { status: 400 }
      );
    }

    // 1. Query ONLY verified, subscribed contacts
    const whereClause: { emailStatus: "ACTIVE"; interests?: { hasSome: string[] } } = {
      emailStatus: "ACTIVE",
    };
    if (Array.isArray(segmentInterests) && segmentInterests.length > 0) {
      whereClause.interests = { hasSome: segmentInterests };
    }

    const recipients = await db.subscriber.findMany({
      where: whereClause,
      select: { id: true, email: true },
    });

    // 2. Create Campaign record (sentAt set upon completion, not at enqueue)
    const campaign = await db.campaign.create({
      data: {
        title,
        subject,
        previewText,
        contentHtml,
        segmentInterests: Array.isArray(segmentInterests) ? segmentInterests : [],
        status: recipients.length > 0 ? "SENDING" : "SENT",
        totalRecipients: recipients.length,
        createdById: user.id,
        sentAt: recipients.length === 0 ? new Date() : null,
      },
    });

    const enqueueErrors: string[] = [];

    // 3. Create CampaignRecipient entries & enqueue pg-boss jobs
    if (recipients.length > 0) {
      await db.campaignRecipient.createMany({
        data: recipients.map((r) => ({
          campaignId: campaign.id,
          subscriberId: r.id,
          status: "QUEUED",
        })),
      });

      const failedEnqueueIds: string[] = [];
      for (const r of recipients) {
        try {
          await enqueueCampaignEmail({
            campaignId: campaign.id,
            subscriberId: r.id,
            email: r.email,
            subject,
            html: contentHtml,
          });
        } catch (err) {
          failedEnqueueIds.push(r.id);
          enqueueErrors.push(err instanceof Error ? err.message : "enqueue_failed");
        }
      }

      if (failedEnqueueIds.length > 0) {
        await db.campaignRecipient.updateMany({
          where: { campaignId: campaign.id, subscriberId: { in: failedEnqueueIds } },
          data: { status: "FAILED", error: "enqueue_failed" },
        });
        await db.campaign.update({
          where: { id: campaign.id },
          data: { failedCount: { increment: failedEnqueueIds.length } },
        });
      }

      // 4. Immediately process a first bounded batch within remaining campaign budget
      const enqueuedRecipients = recipients.filter((r) => !failedEnqueueIds.includes(r.id));
      if (enqueuedRecipients.length > 0) {
        const budget = await getEmailBudgetStatus().catch(() => null);
        const immediateLimit = budget
          ? Math.min(5, budget.campaignRemaining, enqueuedRecipients.length)
          : Math.min(5, enqueuedRecipients.length);

        if (immediateLimit > 0) {
          const firstBatch = enqueuedRecipients.slice(0, immediateLimit);
          runAfterResponse("campaign-initial-batch", async () => {
            for (const r of firstBatch) {
              await processCampaignJob({
                campaignId: campaign.id,
                subscriberId: r.id,
                email: r.email,
                subject,
                html: contentHtml,
              }).catch(() => {});
            }
          });
        }
      }
    }

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "CAMPAIGN_DISPATCH",
      resource: "Campaign",
      resourceId: campaign.id,
      payload: {
        title: campaign.title,
        recipientsCount: recipients.length,
        enqueueErrorsCount: enqueueErrors.length,
      },
    });

    const latest = await db.campaign.findUnique({ where: { id: campaign.id } });

    return NextResponse.json(
      { ...(latest || campaign), enqueueErrors },
      { status: 201 },
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to dispatch campaign";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
