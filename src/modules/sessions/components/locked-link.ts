import type { Route } from "next";

import type { Access } from "@/modules/users/types";

/**
 * Where a link to the app leads someone who may not open it yet (#108):
 * a signed-out visitor logs in, a pending account sees its waiting page.
 */
export const lockedLink = (
  access: Exclude<Access, "approved">
): { href: Route; label: string } =>
  access === "pending"
    ? { href: "/waiting", label: "Waiting for approval" }
    : { href: "/login", label: "Log in to see it" };
