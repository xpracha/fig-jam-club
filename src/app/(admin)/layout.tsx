import type { ReactNode } from "react";

import { AppHeader } from "@/components/site-header/app-header";
import { NavLink } from "@/components/site-header/nav-link";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader />
      <nav
        aria-label="Admin"
        className="mx-auto w-full max-w-6xl px-2 pt-6 sm:px-4"
      >
        <ul className="flex gap-1">
          <li>
            <NavLink href="/admin/users">Users</NavLink>
          </li>
          <li>
            <NavLink href="/admin/instruments">Instruments</NavLink>
          </li>
        </ul>
      </nav>
      {children}
    </div>
  );
}
