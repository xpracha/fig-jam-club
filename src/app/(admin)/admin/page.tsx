import { notFound, redirect } from "next/navigation";

import { canOpenAdmin } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

// Admins land on users (approving pending accounts is the most urgent). The
// admin section is admins only; managers have My sessions (JAM-11).
export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!canOpenAdmin(user?.role)) {
    notFound();
  }
  redirect("/admin/users");
}
