"use server";

// Server actions for the sessions module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath, updateTag } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import {
  canManageSession,
  canManageSessions,
  canSignUp,
} from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

import type { ListenerResult } from "./lib/listeners";
import type { SignUpResult } from "./lib/sign-ups";
import { sessionHref } from "./routes";
import {
  listenerChangeSchema,
  sessionFormSchema,
  sessionStateActionSchema,
  slotChangeSchema,
} from "./schemas";
import {
  changeListener,
  changeSessionState,
  changeSlotSignUp,
  createSession,
  getSessionManagerId,
  PAST_SESSIONS_TAG,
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

// managerOrNothing — the current user when they may create sessions
const managerOrNothing = async () => {
  const user = await getCurrentUser();
  return user && canManageSessions(user.role) ? user : undefined;
};

// mayManage — whether the current user may manage this session: admins any,
// managers only the ones they manage (JAM-11). A missing session can't be
// managed either; the same answer doesn't reveal which ids exist.
const mayManage = async (sessionId: string) => {
  const user = await getCurrentUser();
  if (!(user && canManageSessions(user.role))) {
    return false;
  }
  const managerId = await getSessionManagerId(sessionId);
  return managerId !== undefined && canManageSession(user, managerId);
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
  if (!(await mayManage(id))) {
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
  if (!(await mayManage(parsed.data.id))) {
    return UNAUTHORIZED;
  }
  try {
    const state = await changeSessionState(
      parsed.data.id,
      parsed.data.action,
      new Date()
    );
    revalidateSession(parsed.data.id);
    // A finished session joins the cached past sessions on the home page.
    // Cancelling never touches a finished one, so only finishing expires them.
    if (parsed.data.action === "finish") {
      updateTag(PAST_SESSIONS_TAG);
    }
    return { ok: true, state };
  } catch (error) {
    return toFailure(error);
  }
};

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
  listener: "You're coming as a listener, stop listening to play instead",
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
  revalidatePath("/my-jams");
  return { ok: true };
};

const LISTENER_ERRORS: Record<
  Extract<ListenerResult, { ok: false }>["reason"],
  string
> = {
  closed: "Sign-ups for this session are closed",
  notFound: "This session no longer exists",
  noListeners: "This session takes no listeners",
  alreadyIn: "You're already registered as a listener",
  performer: "You're playing at this session, so you're already in",
  notRegistered: "You're not registered as a listener",
};

// changeListenerAction — come to a session as a listener, or stop (LIST-1 … LIST-3)
export const changeListenerAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = listenerChangeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }

  const user = await getCurrentUser();
  if (!user) {
    return UNAUTHORIZED;
  }
  if (parsed.data.kind === "join" && !canSignUp(user.role)) {
    return { ok: false, error: "Only approved members can register" };
  }

  const result = await changeListener(parsed.data, user);
  if (!result.ok) {
    return { ok: false, error: LISTENER_ERRORS[result.reason] };
  }
  revalidatePath(sessionHref(parsed.data.sessionId));
  revalidatePath("/my-jams");
  return { ok: true };
};
