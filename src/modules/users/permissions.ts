// Role checks shared by pages and server actions. Browser-safe.
// `undefined` is an anonymous visitor: they get no permission a Guest lacks.
import type { Role } from "./types";

/** Members and up suggest and upvote songs; Guests only browse (SONG-1, SONG-4). */
export const canVote = (role: Role | undefined) =>
  role === "member" || role === "manager" || role === "admin";

/** Session managers (and admins) create and edit jam sessions. */
export const canManageSessions = (role: Role | undefined) =>
  role === "manager" || role === "admin";

/** Session managers (and admins) see DRAFT sessions, which they are still building. */
export const canSeeDrafts = (role: Role | undefined) =>
  role === "manager" || role === "admin";

/** Session managers (and admins) edit and remove any song suggestion (SONG-9). */
export const canManageSongs = (role: Role | undefined) =>
  role === "manager" || role === "admin";
