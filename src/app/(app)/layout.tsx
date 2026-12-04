import type { ReactNode } from "react";

import { AppHeader } from "@/modules/users/components/app-header";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader />
      {children}
    </div>
  );
}
