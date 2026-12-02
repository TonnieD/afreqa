import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isShopEnabled } from "@/lib/shop";
import { db } from "@afreqa/core";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminInactivityTimeout } from "@/components/admin/AdminInactivityTimeout";

export default async function AdminConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/admin/login");
  }

  if (user.mustChangePassword) {
    redirect("/admin/change-password");
  }

  let unreadCount = 0;
  try {
    unreadCount = await db.contactMessage.count({
      where: { isRead: false },
    });
  } catch {
    // If DB is offline
  }

  const shopEnabled = await isShopEnabled();

  return (
    <div className="min-h-screen bg-afreqa-midnight text-afreqa-chrome-high flex flex-col lg:flex-row">
      <AdminInactivityTimeout />
      <AdminSidebar user={user} initialUnreadCount={unreadCount} shopEnabled={shopEnabled} />
      <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-10">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
