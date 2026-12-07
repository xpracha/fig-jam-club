"use server";

// Server actions for the sessions module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { canManageSessions } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

import { sessionFormSchema, sessionStateActionSchema } from "./schemas";
import {
  changeSessionState,
  createSession,
  SessionChangeError,
  updateSession,
} from "./server";
import type { SessionState } from "./types";

/** A failed save: a message, plus messages per form field when the input was invalid. */
export type SaveSessionResult =
  | { ok: true; id: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type ChangeSessionStateResult =
  | { ok: true; state: SessionState | null }
  | Extract<ActionResult, { ok: false }>;

const UNAUTHORIZED = { ok: false, error: "Unauthorized" } as const;

// managerOrNothing — the current user when they may manage sessions
const managerOrNothing = async () => {
  const user = await getCurrentUser();
  return user && canManageSessions(user.role) ? user : undefined;
};

// revalidateSession — every page that shows the session
const revalidateSession = (id?: string) => {
  revalidatePath("/");
  revalidatePath("/sessions");
  revalidatePath("/admin/sessions");
  revalidatePath("/my-jams");
  revalidatePath("/my-sessions");
  revalidatePath("/songs");
  if (id) {
    revalidatePath(`/sessions/${id}`);
    revalidatePath(`/sessions/${id}/edit`);
  }
};

// parseForm — the form input, or the messages for the invalid fields
const parseForm = (input: unknown) => {
  const parsed = sessionFormSchema.safeParse(input);
  if (parsed.success) {
    return { data: parsed.data };
  }
  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const path = issue.path.join(".") || "root";
    fieldErrors[path] ??= issue.message;
  }
  return {
    error: {
      ok: false,
      error: "Check the highlighted fields",
      fieldErrors,
    } as const,
  };
};

// toFailure — a broken rule as a message; anything else is a real error
const toFailure = (error: unknown) => {
  if (error instanceof SessionChangeError) {
    return { ok: false, error: error.message } as const;
  }
  throw error;
};

// createSessionAction — save a new session as a draft (JAM-1)
export const createSessionAction = async (
  input: unknown
): Promise<SaveSessionResult> => {
  const form = parseForm(input);
  if (form.error) {
    return form.error;
  }
  const user = await managerOrNothing();
  if (!user) {
    return UNAUTHORIZED;
  }
  try {
    const id = await createSession(form.data, user.id);
    revalidateSession(id);
    return { ok: true, id };
  } catch (error) {
    return toFailure(error);
  }
};

// updateSessionAction — save the session editor (JAM-2 … JAM-5, JAM-8)
export const updateSessionAction = async (
  id: unknown,
  input: unknown
): Promise<SaveSessionResult> => {
  if (typeof id !== "string" || id === "") {
    return { ok: false, error: "Invalid input" };
  }
  const form = parseForm(input);
  if (form.error) {
    return form.error;
  }
  if (!(await managerOrNothing())) {
    return UNAUTHORIZED;
  }
  try {
    await updateSession(id, form.data);
    revalidateSession(id);
    return { ok: true, id };
  } catch (error) {
    return toFailure(error);
  }
};

// changeSessionStateAction — publish, close or reopen sign-ups, finish, or
// cancel (a draft is deleted); see section 4 of the requirements
export const changeSessionStateAction = async (
  input: unknown
): Promise<ChangeSessionStateResult> => {
  const parsed = sessionStateActionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  if (!(await managerOrNothing())) {
    return UNAUTHORIZED;
  }
  try {
    const state = await changeSessionState(
      parsed.data.id,
      parsed.data.action,
      new Date()
    );
    revalidateSession(parsed.data.id);
    return { ok: true, state };
  } catch (error) {
    return toFailure(error);
  }
};
