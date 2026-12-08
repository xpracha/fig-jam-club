import type { Route } from "next";
import { Suspense } from "react";
import type { ReactNode } from "react";

import { NavLink } from "@/components/site-header/nav-link";
import { AppHeader } from "@/modules/users/components/app-header";
import { canOpenAdmin } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

const ADMIN_TABS: { href: Route; label: string }[] = [
  { href: "/admin/sessions", label: "Sessions" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/instruments", label: "Instruments" },
];

const AdminTabs = async () => {
  const user = await getCurrentUser();
  // The admin section is admins only (JAM-11); every page checks it too.
  const tabs = canOpenAdmin(user?.role) ? ADMIN_TABS : [];
  return (
    <ul className="flex gap-1">
      {tabs.map((tab) => (
        <li key={tab.href}>
          <NavLink href={tab.href}>{tab.label}</NavLink>
        </li>
      ))}
    </ul>
  );
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader />
      <nav
        aria-label="Admin"
        className="mx-auto w-full max-w-6xl px-2 pt-6 sm:px-4"
      >
        <Suspense fallback={null}>
          <AdminTabs />
        </Suspense>
      </nav>
      {children}
    </div>
  );
}
