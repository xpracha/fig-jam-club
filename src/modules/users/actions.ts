"use server";

// Server actions for the users module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { listCategories } from "@/modules/instruments/server";

import { canManageUsers } from "./permissions";
import {
  reviewUserSchema,
  setUserRoleSchema,
  updateProfileSchema,
} from "./schemas";
import {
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

  try {
    await updateUserProfile(user.id, {
      ...parsed.data,
      instrumentIds: parsed.data.instrumentIds.filter((id) => known.get(id)),
    });
  } catch (error) {
    if (isEmailUniqueViolation(error)) {
      return emailTaken;
    }
    throw error;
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
  const target = await getUserProfile(parsed.data.userId);
  if (target?.status !== "PENDING") {
    return { ok: false, error: "This registration is no longer pending" };
  }

  await reviewUser(parsed.data, user.id);
  revalidatePath("/admin/users");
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
