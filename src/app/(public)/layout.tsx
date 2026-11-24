import type { ReactNode } from "react";

import { AppHeader } from "@/components/site-header/app-header";
import { getCurrentUser } from "@/modules/users/server";

// Layout for public pages (/sessions). Anyone can open them; the header
// adapts to the visitor (anonymous vs. signed in). The landing page (/) has
// its own (landing) group with an inverted header.
export default async function PublicLayout({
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
