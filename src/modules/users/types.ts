// Shared types for the users module.
export type Role = "guest" | "member" | "manager" | "admin";

/** The signed-in user as the UI needs it (header, layouts). */
export interface CurrentUser {
  id: string;
  name: string;
  role: Role;
}
