import { requireAuth } from "@/lib/auth";
import { db, getEmailBudgetStatus } from "@afreqa/core";
import { CampaignComposer } from "@/components/admin/CampaignComposer";

export const dynamic = "force-dynamic";

export default async function AdminCampaignsPage() {
  const user = await requireAuth("campaigns:manage");

  let campaigns: Array<{
    id: string;
    title: string;
    subject: string;
    status: string;
    totalRecipients: number;
    sentCount: number;
    failedCount: number;
    skippedCount: number;
    sentAt: Date | null;
    createdAt: Date;
  }> = [];
  let budget = {
    used24h: 0,
    dailyLimit: 300,
    transactionalReserve: 100,
    transactionalRemaining: 300,
    campaignRemaining: 200,
    warning80: false,
  };

  try {
    const [dbCampaigns, dbBudget] = await Promise.all([
      db.campaign.findMany({ orderBy: { createdAt: "desc" } }),
      getEmailBudgetStatus(),
    ]);
    campaigns = dbCampaigns;
    budget = dbBudget;
  } catch {
    // If DB offline
  }

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-afreqa-chrome-high/10">
        <h1 className="font-display font-extrabold text-2xl text-afreqa-chrome-high uppercase tracking-wide">
          Email Campaigns &amp; Newsletters
        </h1>
        <p className="text-xs text-afreqa-silver-mid mt-1 font-mono">
          Compose, preview, and dispatch background email broadcasts to verified subscribers
        </p>
      </div>

      <CampaignComposer
        adminEmail={user.email}
        initialBudget={budget}
        initialCampaigns={campaigns}
      />
    </div>
  );
}

