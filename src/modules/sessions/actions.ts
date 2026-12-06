"use server";

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { canSignUp } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

import type { SignUpResult } from "./lib/sign-ups";
import { sessionHref } from "./routes";
import { slotChangeSchema } from "./schemas";
import { changeSlotSignUp } from "./server";

const SIGN_UP_ERRORS: Record<
  Extract<SignUpResult, { ok: false }>["reason"],
  string
> = {
  closed: "Sign-ups for this session are closed",
  notFound: "This slot no longer exists",
  full: "Someone took this slot, join the queue instead",
  notFull: "This slot is free, sign up instead",
  alreadyIn: "You're already in this slot",
  otherInstrument: "You're already on another instrument in this song",
  notPlaying: "You're not signed up for this slot",
  notQueued: "You're not in this queue",
};

// changeSlotAction — sign up or out of a slot, or join or leave its queue (SIGN-1…3)
export const changeSlotAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = slotChangeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Unauthorized" };
  }

  const joins =
    parsed.data.kind === "signUp" || parsed.data.kind === "joinQueue";

  if (joins && !canSignUp(user.role)) {
    return { ok: false, error: "Only approved members can sign up" };
  }

  const result = await changeSlotSignUp(parsed.data, user);
  if (!result.ok) {
    return { ok: false, error: SIGN_UP_ERRORS[result.reason] };
  }
  revalidatePath(sessionHref(parsed.data.sessionId));
  return { ok: true };
};
