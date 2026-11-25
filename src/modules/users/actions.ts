"use server";

// Server actions for the users module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { listActiveInstruments } from "@/modules/instruments/server";

import { updateProfileSchema } from "./schemas";
import { getCurrentUser, updateUserProfile } from "./server";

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
