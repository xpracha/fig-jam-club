"use server";

// Server actions for the users module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";

import type { ActionResult } from "@/lib/action-result";
import { listCategories } from "@/modules/instruments/server";
import { auth } from "@/server/auth";
import { sendEmails } from "@/server/email";

import { reviewedAccountEmail } from "./lib/notifications";
import { canManageUsers } from "./permissions";
import {
  deleteUserSchema,
  reviewUserSchema,
  setUserRoleSchema,
  updateProfileSchema,
} from "./schemas";
import {
  countAdmins,
  deleteUser,
  getCurrentUser,
  getSignedInUser,
  getUserProfile,
  isEmailTaken,
  isEmailUniqueViolation,
  reviewUser,
  setUserRole,
  updateUserProfile,
} from "./server";

// Other modules (songs) still import it from here.
export type { ActionResult } from "@/lib/action-result";

/**
 * Emails a verification link to the signed-in account's new address (AUTH-2).
 * The profile is saved by then, so a failure is only logged.
 */
const sendVerificationLink = async (email: string) => {
  try {
    await auth.api.sendVerificationEmail({
      body: { email, callbackURL: "/profile" },
      headers: await headers(),
    });
  } catch (error) {
    console.error("[auth] verification email", error);
  }
};

export const updateProfileAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  // A pending account edits its profile too (AUTH-3).
  const user = await getSignedInUser();
  if (!user) {
    return { ok: false, error: "Unauthorized" };
  }
  const instruments = await listCategories();
  const known = new Map(instruments.map((i) => [i.id, i.active]));
  if (!parsed.data.instrumentIds.every((id) => known.has(id))) {
    return { ok: false, error: "Pick instruments from the list" };
  }
  const emailTaken = {
    ok: false,
    error: "This email is already used by another account",
  } as const;
  if (await isEmailTaken(parsed.data.email, user.id)) {
    return emailTaken;
  }

  let saved: { emailChanged: boolean };
  try {
    saved = await updateUserProfile(user.id, {
      ...parsed.data,
      instrumentIds: parsed.data.instrumentIds.filter((id) => known.get(id)),
    });
  } catch (error) {
    if (isEmailUniqueViolation(error)) {
      return emailTaken;
    }
    throw error;
  }
  if (saved.emailChanged) {
    await sendVerificationLink(parsed.data.email);
  }
  revalidatePath("/profile");
  return { ok: true };
};

export const reviewUserAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = reviewUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  const user = await getCurrentUser();
  if (!(user && canManageUsers(user.role))) {
    return { ok: false, error: "Unauthorized" };
  }
  // Read before reviewing: rejecting deletes the account and its email.
  const target = await getUserProfile(parsed.data.userId);
  if (target?.status !== "PENDING") {
    return { ok: false, error: "This registration is no longer pending" };
  }

  await reviewUser(parsed.data, user.id);
  revalidatePath("/admin/users");
  // The person learns the decision by email (AUTH-4), sent after the response.
  after(() => sendEmails([reviewedAccountEmail(target, parsed.data.decision)]));
  return { ok: true };
};

export const setUserRoleAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = setUserRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  const user = await getCurrentUser();
  if (!(user && canManageUsers(user.role))) {
    return { ok: false, error: "Unauthorized" };
  }
  // Keeps at least one admin: nobody can demote themselves.
  if (parsed.data.userId === user.id) {
    return { ok: false, error: "You can't change your own role" };
  }
  if (!(await getUserProfile(parsed.data.userId))) {
    return { ok: false, error: "User not found" };
  }

  await setUserRole(parsed.data);
  revalidatePath("/admin/users");
  return { ok: true };
};

// Deleting changes who plays and who listens in every session they joined.
const revalidateAfterDelete = () => revalidatePath("/", "layout");

/** Deletes the signed-in user's own account and logs them out (AUTH-5). */
export const deleteOwnAccountAction = async (): Promise<ActionResult> => {
  // A pending account may delete itself too.
  const user = await getSignedInUser();
  if (!user) {
    return { ok: false, error: "Unauthorized" };
  }
  // Keeps at least one admin, as the user list does (ADM-2).
  if (
    user.status === "APPROVED" &&
    user.role === "admin" &&
    (await countAdmins()) <= 1
  ) {
    return {
      ok: false,
      error: "You're the only admin. Make someone else an admin first.",
    };
  }

  await deleteUser(user.id);
  // The cascade removed the auth session; this clears the cookie.
  await auth.api.signOut({ headers: await headers() });
  revalidateAfterDelete();
  return { ok: true };
};

/**
 * Logs the current user out. A server action, so pages don't ship the
 * better-auth React client just for the "Log out" menu item.
 */
export const signOutAction = async (): Promise<ActionResult> => {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch {
    return { ok: false, error: "Could not log out" };
  }
  return { ok: true };
};

/** Deletes another user's account, for admins only (ADM-2). */
export const deleteUserAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = deleteUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  const user = await getCurrentUser();
  if (!(user && canManageUsers(user.role))) {
    return { ok: false, error: "Unauthorized" };
  }
  // Their own account goes through the profile, so an admin always remains.
  if (parsed.data.userId === user.id) {
    return {
      ok: false,
      error: "Delete your own account from your profile",
    };
  }
  if (!(await getUserProfile(parsed.data.userId))) {
    return { ok: false, error: "User not found" };
  }

  await deleteUser(parsed.data.userId);
  revalidateAfterDelete();
  return { ok: true };
};
