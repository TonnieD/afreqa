import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getSessionUser();

  if (user) {
    if (user.mustChangePassword) {
      redirect("/admin/change-password");
    }
    redirect("/admin");
  }

  return <AdminLoginClient />;
}
