import type { ReactNode } from "react";

import { SiteHeader } from "@/components/site-header/site-header";

// Layout for /login and /signup: logo only, no navigation, so nothing
// distracts from the form. Later: redirect away if already signed in.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      {children}
    </div>
  );
}
