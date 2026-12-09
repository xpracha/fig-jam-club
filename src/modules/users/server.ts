// Queries and business logic for the users module. Server-only: never import this from a client component.
import "server-only";
import { and, count, eq, ne, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { auth } from "@/server/auth";
import { db } from "@/server/db";
import type { Tx } from "@/server/db/helpers";
import { memberInstrument, user } from "@/server/db/schema";

import type {
  ReviewUserInput,
  SetUserRoleInput,
  UpdateProfileInput,
} from "./schemas";
import type {
  Access,
  CurrentUser,
  SignedInUser,
  UserProfile,
  UserRecord,
} from "./types";

/**
 * Anyone signed in, approved or pending, or undefined for a signed-out
 * visitor. Only for what a pending account may use too: the header, its
 * profile and the waiting page (AUTH-3). Permission checks use getCurrentUser.
 */
// cache(): the header reads it in several slots, but it runs once per request.
// The session is read from the database on every request (no cookie cache),
// so an approval takes effect on the next request, without logging in again.
// connection(): a prerender (e.g. a runtime prefetch) has the request headers
// but aborts uncached database reads, so Better Auth would log the aborted
// session query as an error. Waiting for the real request skips it there.
export const getSignedInUser = cache(
  async (): Promise<SignedInUser | undefined> => {
    await connection();
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return undefined;
    }
    const { id, name, role, accountStatus } = session.user;
    return accountStatus === "APPROVED"
      ? { id, name, role, status: "APPROVED" }
      : { id, name, status: "PENDING" };
  }
);

/** What the visitor may open, for pages open to everyone, e.g. the landing (#108). */
export const getAccess = async (): Promise<Access> => {
  const signedIn = await getSignedInUser();
  if (!signedIn) {
    return "signedOut";
  }
  return signedIn.status === "APPROVED" ? "approved" : "pending";
};

/**
 * The signed-in, approved user, or undefined for a signed-out visitor or a
 * pending account, which has no role yet and so no permissions (AUTH-3).
 */
export const getCurrentUser = cache(
  async (): Promise<CurrentUser | undefined> => {
    const signedIn = await getSignedInUser();
    return signedIn?.status === "APPROVED"
      ? { id: signedIn.id, name: signedIn.name, role: signedIn.role }
      : undefined;
  }
);

/**
 * The approved user, for pages only approved accounts may open (#108): a
 * signed-out visitor goes to /login, a pending account to /waiting. The proxy
 * redirects first; this keeps the page safe when it is rendered without it.
 */
export const requireCurrentUser = async (): Promise<CurrentUser> => {
  const signedIn = await getSignedInUser();
  if (!signedIn) {
    redirect("/login");
  }
  if (signedIn.status === "PENDING") {
    redirect("/waiting");
  }
  return { id: signedIn.id, name: signedIn.name, role: signedIn.role };
};

type UserRow = typeof user.$inferSelect;

const toRecord = (row: UserRow): UserRecord => ({
  id: row.id,
  name: row.name,
  surname: row.surname,
  email: row.email,
  role: row.role,
  status: row.accountStatus,
  createdAt: row.createdAt,
});

const instrumentIdsOf = async (userId: string) => {
  const rows = await db
    .select({ categoryId: memberInstrument.categoryId })
    .from(memberInstrument)
    .where(eq(memberInstrument.userId, userId));
  return rows.map((row) => row.categoryId);
};

export const getUserProfile = async (
  userId: string
): Promise<UserProfile | undefined> => {
  const [row, instrumentIds] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, userId) }),
    instrumentIdsOf(userId),
  ]);
  return row && { ...toRecord(row), instrumentIds };
};

/**
 * Every account, oldest first, for the admin's user lists. Without their
 * instruments: nothing there shows them, so they aren't sent to the browser.
 */
export const listUsers = async (): Promise<UserRecord[]> => {
  const rows = await db.query.user.findMany({
    orderBy: (u, { asc }) => [asc(u.createdAt)],
  });
  return rows.map(toRecord);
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

/**
 * A new email is no longer verified: emailChanged tells the caller to send a
 * verification link to it (AUTH-2).
 */
export const updateUserProfile = async (
  userId: string,
  { name, surname, email, instrumentIds }: UpdateProfileInput
): Promise<{ emailChanged: boolean }> => {
  const newEmail = email.toLowerCase();
  return await db.transaction(async (tx) => {
    const before = await tx.query.user.findFirst({
      columns: { email: true },
      where: eq(user.id, userId),
    });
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
        .values(instrumentIds.map((categoryId) => ({ userId, categoryId })));
    }
    return { emailChanged: before !== undefined && before.email !== newEmail };
  });
};

/** Number of accounts, of any status, with each category on their profile. */
export const countPlayersByCategory = async (): Promise<
  Map<string, number>
> => {
  const rows = await db
    .select({ categoryId: memberInstrument.categoryId, players: count() })
    .from(memberInstrument)
    .groupBy(memberInstrument.categoryId);
  return new Map(rows.map((row) => [row.categoryId, row.players]));
};

/** Runs in the caller's transaction, together with hiding the category (INST-2). */
export const removeCategoryFromProfiles = async (
  tx: Tx,
  categoryId: string
): Promise<void> => {
  await tx
    .delete(memberInstrument)
    .where(eq(memberInstrument.categoryId, categoryId));
};

/**
 * Approves or rejects a PENDING account; any other account is left as it is.
 * Rejecting deletes the account (AUTH-4); its sessions, profile instruments
 * and sign-ups go with it (ON DELETE CASCADE).
 */
export const reviewUser = async (
  { userId, decision }: ReviewUserInput,
  reviewerId: string
): Promise<void> => {
  const pending = and(eq(user.id, userId), eq(user.accountStatus, "PENDING"));
  if (decision === "reject") {
    await db.delete(user).where(pending);
    return;
  }
  await db
    .update(user)
    .set({
      accountStatus: "APPROVED",
      approvedAt: new Date(),
      approvedBy: reviewerId,
    })
    .where(pending);
};

/** Number of approved admins, to keep at least one (ADM-2). */
export const countAdmins = async (): Promise<number> => {
  const [row] = await db
    .select({ admins: count() })
    .from(user)
    .where(and(eq(user.role, "admin"), eq(user.accountStatus, "APPROVED")));
  return row?.admins ?? 0;
};

/**
 * Deletes an account (AUTH-5, ADM-2) in one transaction (NFR-3). The database
 * does the rest: the person's sign-ups, listener places, votes, instruments
 * and auth sessions cascade, so the next substitute or waitlisted listener
 * moves up by itself (who plays follows from the queue order and the
 * capacity). Their song suggestions stay with no author, and the sessions they
 * manage stay with no manager (ON DELETE SET NULL).
 */
export const deleteUser = async (userId: string): Promise<void> => {
  await db.transaction(async (tx) => {
    await tx.delete(user).where(eq(user.id, userId));
  });
};

export const setUserRole = async ({
  userId,
  role,
}: SetUserRoleInput): Promise<void> => {
  await db.update(user).set({ role }).where(eq(user.id, userId));
};
