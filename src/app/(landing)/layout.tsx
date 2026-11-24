import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { AppHeader } from "@/components/site-header/app-header";
import { getCurrentUser } from "@/modules/users/server";

// Layout for the landing page (/) only: like (public), but the header sits on
// the brand colour so it blends into the hero below it.
export default async function LandingLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="rounded-control bg-cta text-cta-foreground font-heading focus-ring sr-only z-10 px-4 py-2 font-bold focus:not-sr-only focus:absolute focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <AppHeader user={user} tone="inverted" />
      {children}
      <SiteFooter />
    </div>
  );
}
