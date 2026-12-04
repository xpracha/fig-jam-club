import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { PublicHeader } from "@/modules/users/components/app-header";

// Layout for the landing page (/) only: like (public), but the header sits on
// the brand colour so it blends into the hero below it.
export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="rounded-control bg-cta text-cta-foreground font-heading focus-ring sr-only z-10 px-4 py-2 font-bold focus:not-sr-only focus:absolute focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <PublicHeader tone="inverted" showDashboard />
      {children}
      <SiteFooter />
    </div>
  );
}
