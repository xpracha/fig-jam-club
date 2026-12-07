// Shared types for the users module.
export const ROLES = ["guest", "member", "manager", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  guest: "Guest",
  member: "Member",
  manager: "Session manager",
  admin: "Admin",
};

export const ASSIGNABLE_ROLES = ["member", "manager", "admin"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const ACCOUNT_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "BLOCKED",
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

/** A user as stored (ERD USER + their MEMBER_INSTRUMENT ids). */
export interface UserRecord {
  id: string;
  name: string;
  surname: string;
  email: string;
  role: AssignableRole;
  status: AccountStatus;
  createdAt: Date;
  instrumentIds: string[];
}

/** The signed-in user as the UI needs it (header, layouts). */
export interface CurrentUser {
  id: string;
  name: string;
  role: Role;
}
