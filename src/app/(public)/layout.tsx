import type { ReactNode } from "react";

import { PublicHeader } from "@/components/site-header/app-header";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <PublicHeader />
      {children}
    </div>
  );
}
