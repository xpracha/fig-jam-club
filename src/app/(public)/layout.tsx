import type { ReactNode } from "react";

import { PublicHeader } from "@/modules/users/components/app-header";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <PublicHeader />
      {children}
    </div>
  );
}
