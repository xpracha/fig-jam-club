"use server";

// Server actions for the users module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { listActiveInstruments } from "@/modules/instruments/server";

import { canManageUsers } from "./permissions";
import {
  reviewUserSchema,
  setUserRoleSchema,
  updateProfileSchema,
} from "./schemas";
import {
  getCurrentUser,
  getUserProfile,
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
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Unauthorized" };
  }
  const active = await listActiveInstruments();
  const activeIds = new Set(active.map((i) => i.id));
  if (!parsed.data.instrumentIds.every((id) => activeIds.has(id))) {
    return { ok: false, error: "Pick instruments from the list" };
  }

  await updateUserProfile(user.id, parsed.data);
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

  await reviewUser(parsed.data);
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
