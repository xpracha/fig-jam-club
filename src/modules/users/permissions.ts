// Role checks shared by pages and server actions. Browser-safe.
// `undefined` is a signed-out visitor or a pending account: neither has a role,
// so neither gets any of these permissions (AUTH-3).
import type { CurrentUser, Role } from "./types";

/** Members and up suggest and upvote songs (SONG-1, SONG-4). */
export const canVote = (role: Role | undefined) =>
  role === "member" || role === "manager" || role === "admin";

/** Members and up sign up for slots and join substitute queues (SIGN-1, SIGN-2). */
export const canSignUp = (role: Role | undefined) =>
  role === "member" || role === "manager" || role === "admin";

/** Session managers (and admins) create jam sessions (JAM-1). */
export const canManageSessions = (role: Role | undefined) =>
  role === "manager" || role === "admin";

/** Admins manage, and see, every session, also in the admin section (JAM-11). */
export const canSeeAllSessions = (role: Role | undefined) => role === "admin";

/**
 * Whether the user may edit, publish or cancel a session, and see it while it
 * is a draft: admins any, session managers only the ones they manage. One whose
 * manager deleted their account (`managerId` null) only admins (JAM-11).
 */
export const canManageSession = (
  user: CurrentUser | undefined,
  managerId: string | null
) =>
  canSeeAllSessions(user?.role) ||
  (user?.role === "manager" && managerId === user.id);

/** Session managers (and admins) edit and remove any song suggestion (SONG-9). */
export const canManageSongs = (role: Role | undefined) =>
  role === "manager" || role === "admin";

/** Only admins open the admin section (section 2). */
export const canOpenAdmin = (role: Role | undefined) => role === "admin";

/** Only admins approve registrations and change roles. */
export const canManageUsers = (role: Role) => role === "admin";

/** Only admins manage the instrument inventory. */
export const canManageInstruments = (role: Role) => role === "admin";
