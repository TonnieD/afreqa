import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import {
  appendUnsubscribeFooter,
  buildCampaignUnsubscribeUrl,
  checkRateLimit,
  hasPermission,
  recordAuditLog,
  sendBudgetedEmail,
} from "@afreqa/core";

export async function POST(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "campaigns:manage")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateCheck = await checkRateLimit(`rate:campaign-test:${user.id}`, 5, 3600).catch(() => ({
    allowed: true,
    remaining: 4,
    resetInSeconds: 3600,
  }));

  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit reached (max 5 campaign tests per hour)." },
      { status: 429 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    subject?: string;
    contentHtml?: string;
  };
  const subject = typeof body.subject === "string" && body.subject.trim()
    ? `[TEST] ${body.subject.trim()}`
    : "[TEST] Afreqa Campaign Preview";
  const html = typeof body.contentHtml === "string" && body.contentHtml.trim()
    ? body.contentHtml
    : "<p>Campaign preview test.</p>";

  const unsubUrl = buildCampaignUnsubscribeUrl(user.email);
  const fullHtml = appendUnsubscribeFooter(html, unsubUrl);

  const result = await sendBudgetedEmail(
    {
      to: user.email,
      subject,
      html: fullHtml,
      headers: {
        "List-Unsubscribe": `<${unsubUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    },
    "test",
  );

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: "CAMPAIGN_TEST_EMAIL",
    resource: "Campaign",
    payload: { status: result.status },
  });

  return NextResponse.json(result);
}
