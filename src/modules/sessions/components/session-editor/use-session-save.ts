"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { FieldPath, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { createSessionAction, updateSessionAction } from "../../actions";
import type { SaveSessionResult } from "../../actions";
import { countSignOuts, formatSignOuts } from "../../lib/sign-outs";
import { sessionEditHref } from "../../routes";
import type { SessionFormInput } from "../../schemas";
import type { EditableSession } from "../../types";

/** A save that would sign people out, waiting for the manager to confirm. */
interface PendingSave {
  values: SessionFormInput;
  /** "2 players and 1 listener" */
  who: string;
}

/**
 * Saving the session editor: creates a new session as a draft, saves an
 * existing one, and on a published session asks first when the save signs
 * people out (JAM-8, LIST-2).
 */
export const useSessionSave = (
  session: EditableSession,
  form: UseFormReturn<SessionFormInput>,
  published: boolean
) => {
  const router = useRouter();
  const [pending, setPending] = useState<PendingSave | null>(null);
  const [saving, startSaving] = useTransition();

  // persist — saves the form on the server; false when it was refused or
  // the editor moves to the new session
  const persist = async (values: SessionFormInput): Promise<boolean> => {
    let result: SaveSessionResult;
    try {
      result = session.id
        ? await updateSessionAction(session.id, values)
        : await createSessionAction(values);
    } catch {
      // An unexpected failure (database, network): the form keeps its values.
      toast.error("The session couldn't be saved. Try again.");
      return false;
    }
    if (!result.ok) {
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        form.setError(field as FieldPath<SessionFormInput>, { message });
      }
      toast.error(result.error);
      return false;
    }
    form.reset(values);
    if (!session.id) {
      toast.success("Draft saved");
      router.replace(sessionEditHref(result.id));
      return false;
    }
    return true;
  };

  const saveNow = async (values: SessionFormInput) => {
    if (await persist(values)) {
      toast.success("Session saved");
    }
  };

  const save = form.handleSubmit(async (values) => {
    const who = published
      ? formatSignOuts(countSignOuts(session, values))
      : null;
    if (who) {
      setPending({ values, who });
      return;
    }
    await saveNow(values);
  });

  const confirm = () => {
    if (pending) {
      const { values } = pending;
      setPending(null);
      startSaving(() => saveNow(values));
    }
  };

  return {
    handleSave: save,
    persist,
    saving,
    /** Who the waiting save signs out; null when nothing waits. */
    signOuts: pending?.who ?? null,
    handleConfirm: confirm,
    handleDismiss: () => setPending(null),
  };
};
