import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import {
  checkRateLimit,
  recordAuditLog,
  sendBudgetedEmail,
} from "@afreqa/core";

export async function POST(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || (user.role !== "SUPER_ADMIN" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateCheck = await checkRateLimit(`rate:test-email:${user.id}`, 5, 3600).catch(() => ({
    allowed: true,
    remaining: 4,
    resetInSeconds: 3600,
  }));

  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit reached (max 5 test emails per hour)." },
      { status: 429 },
    );
  }

  const result = await sendBudgetedEmail(
    {
      to: user.email,
      subject: "[AFREQA OPS] Test Email Delivery Check",
      html: `<p>Hello ${user.name || user.email},</p><p>This is a live test email from Afreqa Operations Settings.</p>`,
    },
    "test",
  );

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: "ADMIN_TEST_EMAIL",
    resource: "Mail",
    payload: { status: result.status },
  });

  return NextResponse.json(result);
}
