import type { Route } from "next";
import { Suspense } from "react";
import type { ReactNode } from "react";

import { NavLink } from "@/components/site-header/nav-link";
import { AppHeader } from "@/modules/users/components/app-header";
import {
  canManageInstruments,
  canManageSessions,
  canManageUsers,
} from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";
import type { Role } from "@/modules/users/types";

const ADMIN_TABS: {
  href: Route;
  label: string;
  allowed: (role: Role) => boolean;
}[] = [
  { href: "/admin/sessions", label: "Sessions", allowed: canManageSessions },
  { href: "/admin/users", label: "Users", allowed: canManageUsers },
  {
    href: "/admin/instruments",
    label: "Instruments",
    allowed: canManageInstruments,
  },
];

const AdminTabs = async () => {
  const user = await getCurrentUser();
  // Only the tabs the user may open: managers see just Sessions.
  const tabs = user ? ADMIN_TABS.filter((tab) => tab.allowed(user.role)) : [];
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
