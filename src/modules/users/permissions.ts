// Role checks shared by pages and server actions. Browser-safe.
import type { Role } from "./types";

/** Session managers (and admins) create and edit jam sessions. */
export const canManageSessions = (role: Role) =>
  role === "manager" || role === "admin";

/** Only admins approve registrations and change roles. */
export const canManageUsers = (role: Role) => role === "admin";
