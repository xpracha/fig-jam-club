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
  member: [SESSIONS_NAV_ITEM, SONGS, MY_JAMS],
  // No admin section for managers: they manage their sessions on My sessions.
  manager: [SESSIONS_NAV_ITEM, SONGS, MY_JAMS, MY_SESSIONS],
  admin: [SESSIONS_NAV_ITEM, SONGS, MY_JAMS, MY_SESSIONS, ADMIN],
};

/**
 * The links of a signed-in user. A pending account (no role) gets none: it may
 * open only its profile and log out, both in the avatar menu (AUTH-3).
 */
export const getAppNav = (role: Role | undefined): NavItem[] =>
  role ? APP_NAV[role] : [];
