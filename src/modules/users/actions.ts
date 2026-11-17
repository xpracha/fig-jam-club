"use server";

// Server actions for the users module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { updateProfileSchema } from "./schemas";
import { updateUserProfile } from "./server";

export type ActionResult = { ok: true } | { ok: false; error: string };

export const updateProfileAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }

  // Not implemented yet: read the signed-in user from the session, e.g.
  //   const session = await auth.api.getSession({ headers: await headers() });
  //   if (!session) return { ok: false, error: "Unauthorized" };
  const userId = "";

  await updateUserProfile(userId, parsed.data);
  return { ok: true };
};
