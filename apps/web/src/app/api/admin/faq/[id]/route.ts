import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import { db, hasPermission, recordAuditLog } from "@afreqa/core";
import { validateFaqPayload } from "@/lib/faq-validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await db.faqItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "FAQ item not found" }, { status: 404 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;

    if (Object.keys(body).length === 1 && typeof body.isPublished === "boolean") {
      const updated = await db.faqItem.update({
        where: { id },
        data: { isPublished: body.isPublished },
      });
      await recordAuditLog({
        userId: user.id,
        userEmail: user.email,
        action: "FAQ_PUBLISH_TOGGLE",
        resource: "FaqItem",
        resourceId: id,
        payload: { isPublished: updated.isPublished },
      });
      revalidatePath("/faq");
      return NextResponse.json(updated);
    }

    const validated = validateFaqPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const updated = await db.faqItem.update({
      where: { id },
      data: validated.data,
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "FAQ_UPDATE",
      resource: "FaqItem",
      resourceId: id,
      payload: { question: updated.question, category: updated.category },
    });

    revalidatePath("/faq");
    return NextResponse.json(updated);
  } catch (err) {
    console.error("[admin/faq/[id] PATCH]", err);
    return NextResponse.json({ error: "Failed to update FAQ item" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await db.faqItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "FAQ item not found" }, { status: 404 });
  }

  await db.faqItem.delete({ where: { id } });

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: "FAQ_DELETE",
    resource: "FaqItem",
    resourceId: id,
    payload: { question: existing.question },
  });

  revalidatePath("/faq");
  return NextResponse.json({ ok: true });
}
