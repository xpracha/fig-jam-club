import type { ReactNode } from "react";

import { AppHeader } from "@/components/site-header/app-header";
import { getCurrentUser } from "@/modules/users/server";

// Layout for signed-in pages (/songs, /my-jams, /profile).
// Later: redirect to /login when there is no user.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader user={user} />
      {children}
    </div>
  );
}
