import type { ReactNode } from "react";

import { AppHeader } from "@/components/site-header/app-header";
import { getCurrentUser } from "@/modules/users/server";

// Layout for staff pages (/admin). Same header as the app for now; this is
// the place for an admin sub-navigation (users, instruments, settings) later.
// Later: redirect away unless the user is a manager or admin.
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader user={user} />
      {children}
    </div>
  );
}
