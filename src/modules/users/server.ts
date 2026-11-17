// Queries and business logic for the users module. Server-only: never import this from a client component.
import "server-only";
import type { UpdateProfileInput } from "./schemas";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
}

// Not implemented yet: query the user table via `db` from "@/server/db".
export const getUserProfile = async (
  _userId: string
): Promise<UserProfile | null> => {
  await Promise.resolve();
  throw new Error("Not implemented");
};

// Not implemented yet: update the user table via `db` from "@/server/db".
export const updateUserProfile = async (
  _userId: string,
  _input: UpdateProfileInput
): Promise<void> => {
  await Promise.resolve();
  throw new Error("Not implemented");
};
