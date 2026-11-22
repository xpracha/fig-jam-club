import type { Route } from "next";

import type { Role } from "@/modules/users/types";

export interface NavItem {
  href: Route;
  label: string;
}

const SESSIONS: NavItem = { href: "/sessions", label: "Sessions" };
const SONGS: NavItem = { href: "/songs", label: "Songs" };
const MY_JAMS: NavItem = { href: "/my-jams", label: "My jams" };
const ADMIN: NavItem = { href: "/admin", label: "Admin" };

/** Public pages: what anyone on a public page sees, signed in or not. */
export const PUBLIC_NAV: NavItem[] = [SESSIONS];

/**
 * Signed-in area: links per role. Record<Role, …> makes TypeScript complain
 * if a new role is added to `Role` and not listed here.
 */
const APP_NAV: Record<Role, NavItem[]> = {
  guest: [SESSIONS, SONGS],
  member: [SESSIONS, SONGS, MY_JAMS],
  manager: [SESSIONS, SONGS, MY_JAMS, ADMIN],
  admin: [SESSIONS, SONGS, MY_JAMS, ADMIN],
};

export const getAppNav = (role: Role): NavItem[] => APP_NAV[role];
