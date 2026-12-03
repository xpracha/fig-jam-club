// Queries and business logic for the users module. Server-only: never import this from a client component.
import "server-only";
import { cache } from "react";

import type { UpdateProfileInput } from "./schemas";
import type { CurrentUser } from "./types";

// Mock until auth is implemented. Change `role` to "guest", "member" or
// "manager" to see how the header changes.
const MOCK_USER: CurrentUser = { id: "mock", name: "Demo", role: "admin" };

/**
 * The signed-in user, or undefined for an anonymous visitor.
 * Not implemented yet: read the session with Better Auth, e.g.
 *   const session = await auth.api.getSession({ headers: await headers() });
 * Every layout calls this, so only this function changes once auth exists.
 */
// cache(): the header reads it in several slots, but it runs once per request.
export const getCurrentUser = cache(
  async (): Promise<CurrentUser | undefined> => {
    await Promise.resolve();
    return MOCK_USER;
  }
);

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
