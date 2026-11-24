import type { ReactNode } from "react";

import { AppHeader } from "@/components/site-header/app-header";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader />
      {children}
    </div>
  );
}
