import type { Route } from "next";

export interface NavItem {
  href: Route;
  label: string;
}

export const SESSIONS_NAV_ITEM: NavItem = {
  href: "/sessions",
  label: "Sessions",
};

/** Public pages: what anyone on a public page sees, signed in or not. */
export const PUBLIC_NAV: NavItem[] = [SESSIONS_NAV_ITEM];
