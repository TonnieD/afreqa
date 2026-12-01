import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/csrf";
import { getSessionUser } from "@/lib/auth";
import { db, hasPermission, recordAuditLog } from "@afreqa/core";
import { validateFaqPayload } from "@/lib/faq-validation";

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:read")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await db.faqItem.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const validated = validateFaqPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const maxSort = await db.faqItem.aggregate({ _max: { sortOrder: true } });
    const nextSort = (maxSort._max.sortOrder ?? -1) + 1;

    const created = await db.faqItem.create({
      data: {
        ...validated.data,
        sortOrder: nextSort,
      },
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "FAQ_CREATE",
      resource: "FaqItem",
      resourceId: created.id,
      payload: { question: created.question, category: created.category },
    });

    revalidatePath("/faq");
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[admin/faq POST]", err);
    return NextResponse.json({ error: "Failed to create FAQ item" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const originError = assertSameOrigin(req);
  if (originError) return originError;

  const user = await getSessionUser(req);
  if (!user || !hasPermission(user.role, "events:write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { orderedIds?: string[] };
    if (!Array.isArray(body.orderedIds) || body.orderedIds.length === 0) {
      return NextResponse.json({ error: "orderedIds array is required." }, { status: 400 });
    }

    await db.$transaction(
      body.orderedIds.map((id, idx) =>
        db.faqItem.updateMany({
          where: { id },
          data: { sortOrder: idx },
        }),
      ),
    );

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: "FAQ_REORDER",
      resource: "FaqItem",
      payload: { count: body.orderedIds.length },
    });

    revalidatePath("/faq");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/faq PATCH]", err);
    return NextResponse.json({ error: "Failed to reorder FAQs" }, { status: 500 });
  }
}
