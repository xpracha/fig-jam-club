// Role checks shared by pages and server actions. Browser-safe.
// `undefined` is an anonymous visitor: they get no permission a Guest lacks.
import { ACCOUNT_STATUSES, ASSIGNABLE_ROLES } from "./types";
import type { AccountStatus, AssignableRole, Role } from "./types";

/** Members and up suggest and upvote songs; Guests only browse (SONG-1, SONG-4). */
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

/**
 * Only admins delete a suggestion that is on a setlist: it comes off every
 * setlist, and the performers signed up for it are signed out and emailed.
 */
export const canRemoveAnySong = (role: Role | undefined) => role === "admin";

/** Only admins approve registrations and change roles. */
export const canManageUsers = (role: Role) => role === "admin";

/** Only admins manage the instrument inventory. */
export const canManageInstruments = (role: Role) => role === "admin";

export const isAssignableRole = (value: string): value is AssignableRole =>
  (ASSIGNABLE_ROLES as readonly string[]).includes(value);

export const isAccountStatus = (value: string): value is AccountStatus =>
  (ACCOUNT_STATUSES as readonly string[]).includes(value);

/** Pending, rejected and blocked accounts keep only Guest permissions (README "Roles"). */
export const effectiveRole = (role: string, accountStatus: string): Role =>
  accountStatus === "APPROVED" && isAssignableRole(role) ? role : "guest";
