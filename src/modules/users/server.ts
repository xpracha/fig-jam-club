// Queries and business logic for the users module. Server-only: never import this from a client component.
import "server-only";
import { cache } from "react";

import { MOCK_USERS } from "./mock";
import type {
  ReviewUserInput,
  SetUserRoleInput,
  UpdateProfileInput,
} from "./schemas";
import type { CurrentUser, UserRecord } from "./types";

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

export const getUserProfile = async (
  userId: string
): Promise<UserRecord | undefined> => {
  await Promise.resolve();
  return MOCK_USERS.find((u) => u.id === userId);
};

export const listUsers = async (): Promise<UserRecord[]> => {
  await Promise.resolve();
  return MOCK_USERS;
};

export const updateUserProfile = async (
  userId: string,
  input: UpdateProfileInput
): Promise<void> => {
  await Promise.resolve();
  const user = MOCK_USERS.find((u) => u.id === userId);
  if (user) {
    Object.assign(user, input);
  }
};

/** Number of accounts, of any status, with each instrument on their profile. */
export const countPlayersByInstrument = async (): Promise<
  Map<string, number>
> => {
  const users = await listUsers();
  const counts = new Map<string, number>();
  for (const id of users.flatMap((u) => u.instrumentIds)) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
};

export const removeInstrumentFromProfiles = (instrumentId: string): void => {
  for (const user of MOCK_USERS) {
    user.instrumentIds = user.instrumentIds.filter((id) => id !== instrumentId);
  }
};

export const reviewUser = async ({
  userId,
  decision,
}: ReviewUserInput): Promise<void> => {
  await Promise.resolve();
  const user = MOCK_USERS.find((u) => u.id === userId);
  if (user) {
    user.status = decision === "approve" ? "APPROVED" : "REJECTED";
  }
};

export const setUserRole = async ({
  userId,
  role,
}: SetUserRoleInput): Promise<void> => {
  await Promise.resolve();
  const user = MOCK_USERS.find((u) => u.id === userId);
  if (user) {
    user.role = role;
  }
};
