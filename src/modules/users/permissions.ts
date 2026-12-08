// Role checks shared by pages and server actions. Browser-safe.
// `undefined` is a signed-out visitor or a pending account: neither has a role,
// so neither gets any of these permissions (AUTH-3).
import type { Role } from "./types";

/** Members and up suggest and upvote songs (SONG-1, SONG-4). */
export const canVote = (role: Role | undefined) =>
  role === "member" || role === "manager" || role === "admin";

/** Members and up sign up for slots and join substitute queues (SIGN-1, SIGN-2). */
export const canSignUp = (role: Role | undefined) =>
  role === "member" || role === "manager" || role === "admin";

/** Session managers (and admins) create and edit jam sessions. */
export const canManageSessions = (role: Role | undefined) =>
  role === "manager" || role === "admin";

/** Admins see every session on My sessions; managers see the ones they manage. */
export const canSeeAllSessions = (role: Role | undefined) => role === "admin";

/** Session managers (and admins) see DRAFT sessions, which they are still building. */
export const canSeeDrafts = (role: Role | undefined) =>
  role === "manager" || role === "admin";

/** Session managers (and admins) edit and remove any song suggestion (SONG-9). */
export const canManageSongs = (role: Role | undefined) =>
  role === "manager" || role === "admin";

/** Only admins approve registrations and change roles. */
export const canManageUsers = (role: Role) => role === "admin";

/** Only admins manage the instrument inventory. */
export const canManageInstruments = (role: Role) => role === "admin";
