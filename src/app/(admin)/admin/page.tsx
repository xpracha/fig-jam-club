import { notFound, redirect } from "next/navigation";

import { canManageSessions, canManageUsers } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

// Admins land on users (approving pending accounts is the most urgent),
// managers on sessions, the only admin page they may open.
export default async function AdminPage() {
  const user = await getCurrentUser();
  if (user && canManageUsers(user.role)) {
    redirect("/admin/users");
  }
  if (user && canManageSessions(user.role)) {
    redirect("/admin/sessions");
  }
  notFound();
}
