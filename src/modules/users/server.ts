// Queries and business logic for the users module. Server-only: never import this from a client component.
import "server-only";
import { and, count, eq, ne, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { cache } from "react";

import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { memberInstrument, user } from "@/server/db/schema";

import {
  effectiveRole,
  isAccountStatus,
  isAssignableRole,
} from "./permissions";
import type {
  ReviewUserInput,
  SetUserRoleInput,
  UpdateProfileInput,
} from "./schemas";
import type { CurrentUser, UserRecord } from "./types";

/**
 * The signed-in user, or undefined for an anonymous visitor. Accounts that are
 * not approved get the Guest role (see effectiveRole).
 */
// cache(): the header reads it in several slots, but it runs once per request.
export const getCurrentUser = cache(
  async (): Promise<CurrentUser | undefined> => {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return undefined;
    }
    const { id, name, role, accountStatus } = session.user;
    return { id, name, role: effectiveRole(role, accountStatus) };
  }
);

type UserRow = typeof user.$inferSelect;

const toRecord = (row: UserRow, instrumentIds: string[]): UserRecord => ({
  id: row.id,
  name: row.name,
  surname: row.surname,
  email: row.email,
  role: isAssignableRole(row.role) ? row.role : "member",
  status: isAccountStatus(row.accountStatus) ? row.accountStatus : "PENDING",
  createdAt: row.createdAt,
  instrumentIds,
});

const instrumentIdsOf = async (userId: string) => {
  const rows = await db
    .select({ instrumentId: memberInstrument.instrumentId })
    .from(memberInstrument)
    .where(eq(memberInstrument.userId, userId));
  return rows.map((row) => row.instrumentId);
};

export const getUserProfile = async (
  userId: string
): Promise<UserRecord | undefined> => {
  const [row, instrumentIds] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, userId) }),
    instrumentIdsOf(userId),
  ]);
  return row && toRecord(row, instrumentIds);
};

/** Every account, oldest first, each with the instruments on their profile. */
export const listUsers = async (): Promise<UserRecord[]> => {
  const [rows, links] = await Promise.all([
    db.query.user.findMany({ orderBy: (u, { asc }) => [asc(u.createdAt)] }),
    db.select().from(memberInstrument),
  ]);
  const byUser = Map.groupBy(links, (link) => link.userId);
  return rows.map((row) =>
    toRecord(
      row,
      (byUser.get(row.id) ?? []).map((link) => link.instrumentId)
    )
  );
};

/** Emails are unique; Better Auth stores them lowercase. */
export const isEmailTaken = async (email: string, exceptUserId: string) => {
  const taken = await db.query.user.findFirst({
    columns: { id: true },
    where: and(eq(user.email, email.toLowerCase()), ne(user.id, exceptUserId)),
  });
  return taken !== undefined;
};

/** isEmailTaken can race another save; the UNIQUE index has the final word. */
export const isEmailUniqueViolation = (error: unknown) =>
  error instanceof Error &&
  error.cause instanceof Error &&
  error.cause.message.includes("UNIQUE constraint failed: user.email");

/** A new email is no longer verified. */
export const updateUserProfile = async (
  userId: string,
  { name, surname, email, instrumentIds }: UpdateProfileInput
): Promise<void> => {
  const newEmail = email.toLowerCase();
  await db.transaction(async (tx) => {
    await tx
      .update(user)
      .set({
        name,
        surname,
        email: newEmail,
        emailVerified: sql`${user.emailVerified} and ${user.email} = ${newEmail}`,
      })
      .where(eq(user.id, userId));
    await tx
      .delete(memberInstrument)
      .where(eq(memberInstrument.userId, userId));
    if (instrumentIds.length > 0) {
      await tx
        .insert(memberInstrument)
        .values(
          instrumentIds.map((instrumentId) => ({ userId, instrumentId }))
        );
    }
  });
};

/** Number of accounts, of any status, with each instrument on their profile. */
export const countPlayersByInstrument = async (): Promise<
  Map<string, number>
> => {
  const rows = await db
    .select({ instrumentId: memberInstrument.instrumentId, players: count() })
    .from(memberInstrument)
    .groupBy(memberInstrument.instrumentId);
  return new Map(rows.map((row) => [row.instrumentId, row.players]));
};

export const removeInstrumentFromProfiles = async (
  instrumentId: string
): Promise<void> => {
  await db
    .delete(memberInstrument)
    .where(eq(memberInstrument.instrumentId, instrumentId));
};

/** Approves or rejects a PENDING account; any other account is left as it is. */
export const reviewUser = async (
  { userId, decision }: ReviewUserInput,
  reviewerId: string
): Promise<void> => {
  await db
    .update(user)
    .set(
      decision === "approve"
        ? {
            accountStatus: "APPROVED",
            approvedAt: new Date(),
            approvedBy: reviewerId,
          }
        : { accountStatus: "REJECTED" }
    )
    .where(and(eq(user.id, userId), eq(user.accountStatus, "PENDING")));
};

export const setUserRole = async ({
  userId,
  role,
}: SetUserRoleInput): Promise<void> => {
  await db.update(user).set({ role }).where(eq(user.id, userId));
};
