// Shared types for the users module.
// Roles of approved accounts; a pending account has no role yet (section 2).
export const ROLES = ["member", "manager", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  member: "Member",
  manager: "Session manager",
  admin: "Admin",
};

// The user.account_status enum. There is no rejected status: rejecting
// deletes the account (AUTH-4).
export const ACCOUNT_STATUSES = ["PENDING", "APPROVED"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

/** A user as stored (ERD USER), as the admin's user lists show them. */
export interface UserRecord {
  id: string;
  name: string;
  surname: string;
  email: string;
  role: Role;
  status: AccountStatus;
  createdAt: Date;
}

/** A user with their MEMBER_INSTRUMENT ids, for the profile. */
export interface UserProfile extends UserRecord {
  instrumentIds: string[];
}

/** The signed-in, approved user, whose role the permission checks use. */
export interface CurrentUser {
  id: string;
  name: string;
  role: Role;
}

/**
 * Anyone signed in, approved or not: the header, the profile and the waiting
 * page need them; a pending account has no role and no permissions (AUTH-3).
 */
export type SignedInUser =
  | (CurrentUser & { status: "APPROVED" })
  | { id: string; name: string; status: "PENDING" };

/** What the visitor may open: the app (approved), the waiting page, or log in (#108). */
export type Access = "approved" | "pending" | "signedOut";
