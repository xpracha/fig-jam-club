import type { Route } from "next";

export interface NavItem {
  href: Route;
  label: string;
}

export const SESSIONS_NAV_ITEM: NavItem = {
  href: "/sessions",
  label: "Sessions",
};
