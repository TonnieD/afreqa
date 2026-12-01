import { requireAuth } from "@/lib/auth";
import { db } from "@afreqa/core";
import { FaqManager } from "@/components/admin/FaqManager";

export const dynamic = "force-dynamic";

export default async function AdminFaqPage() {
  await requireAuth("events:write");

  const items = await db.faqItem.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-afreqa-chrome-high/10">
        <h1 className="font-display font-extrabold text-2xl text-afreqa-chrome-high uppercase tracking-wide">
          FAQ Management
        </h1>
        <p className="text-xs text-afreqa-silver-mid mt-1 font-mono">
          Manage public questions, categories, and ordering on /faq
        </p>
      </div>

      <FaqManager initialItems={items} />
    </div>
  );
}
