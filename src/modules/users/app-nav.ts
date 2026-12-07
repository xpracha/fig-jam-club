import { SESSIONS_NAV_ITEM } from "@/components/site-header/nav-items";
import type { NavItem } from "@/components/site-header/nav-items";

import type { Role } from "./types";

const SONGS: NavItem = { href: "/songs", label: "Songs" };
const MY_JAMS: NavItem = { href: "/my-jams", label: "My jams" };
const MY_SESSIONS: NavItem = { href: "/my-sessions", label: "My sessions" };
const ADMIN: NavItem = { href: "/admin", label: "Admin" };

/**
 * Signed-in area: links per role. Record<Role, …> makes TypeScript complain
 * if a new role is added to `Role` and not listed here.
 */
const APP_NAV: Record<Role, NavItem[]> = {
  guest: [SESSIONS_NAV_ITEM, SONGS],
  member: [SESSIONS_NAV_ITEM, SONGS, MY_JAMS],
  manager: [SESSIONS_NAV_ITEM, SONGS, MY_JAMS, MY_SESSIONS, ADMIN],
  admin: [SESSIONS_NAV_ITEM, SONGS, MY_JAMS, MY_SESSIONS, ADMIN],
};

export const getAppNav = (role: Role): NavItem[] => APP_NAV[role];
