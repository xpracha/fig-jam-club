"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { changeSessionStateAction } from "../../actions";
import { MY_SESSIONS_HREF } from "../../routes";
import type { SessionFormInput } from "../../schemas";
import { availableActions, hasStarted, nextState } from "../../state";
import type { SessionAction } from "../../state";
import type { EditableSession, SessionState } from "../../types";

export type ForwardAction = Exclude<SessionAction, "cancel">;

export const ACTION_BUTTONS: Record<
  ForwardAction,
  { label: string; done: string; variant: "cta" | "outline" }
> = {
  publish: {
    label: "Publish session",
    done: "Session published, sign-ups are open",
    variant: "cta",
  },
  closeSignups: {
    label: "Close sign-ups",
    done: "Sign-ups closed",
    variant: "outline",
  },
  reopenSignups: {
    label: "Reopen sign-ups",
    done: "Sign-ups reopened",
    variant: "outline",
  },
  finish: {
    label: "Finish session",
    done: "Session finished",
    variant: "outline",
  },
};

interface SessionActionsOptions {
  session: EditableSession;
  state: SessionState;
  /** Shows the state the server moved the session to. */
  onStateChange: (state: SessionState) => void;
  form: UseFormReturn<SessionFormInput>;
  /** Saves the form; false when it was refused. */
  persist: (values: SessionFormInput) => Promise<boolean>;
}

/**
 * The actions that change the session's state: publish, close or reopen
 * sign-ups, finish, cancel (section 4 of the requirements).
 */
export const useSessionActions = ({
  session,
  state,
  onStateChange,
  form,
  persist,
}: SessionActionsOptions) => {
  const router = useRouter();
  // useTransition resets the pending state even when the action throws.
  const [busy, startChange] = useTransition();
  // The last action clicked, so only its button shows a spinner.
  const [running, setRunning] = useState<SessionAction | null>(null);
  const { isSubmitting } = form.formState;

  // transition — runs the state change on the server, then shows it
  const transition = (action: SessionAction, done: string) => {
    const { id } = session;
    if (!(id && nextState(state, action))) {
      return;
    }
    startChange(async () => {
      try {
        const result = await changeSessionStateAction({ id, action });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(done);
        if (result.state === null) {
          // A deleted draft has no page left to stay on.
          router.push(MY_SESSIONS_HREF);
          return;
        }
        onStateChange(result.state);
      } catch {
        toast.error("The change couldn't be saved. Try again.");
      }
    });
  };

  const runAction = (action: SessionAction) => {
    setRunning(action);
    switch (action) {
      case "publish": {
        // Publishing saves first, so an invalid session can't go public.
        void form.handleSubmit(async (values) => {
          if (await persist(values)) {
            transition("publish", ACTION_BUTTONS.publish.done);
          }
        })();
        return;
      }
      case "finish": {
        // Business rule 9, checked against the saved start time: an unsaved
        // date typed into the form must not let a future session finish.
        const savedStartsAt =
          form.formState.defaultValues?.startsAt ?? session.startsAt;
        if (!hasStarted(savedStartsAt, new Date())) {
          toast.error("A session can be finished only after it starts");
          return;
        }
        transition("finish", ACTION_BUTTONS.finish.done);
        return;
      }
      case "cancel": {
        transition(
          "cancel",
          state === "DRAFT" ? "Draft deleted" : "Session cancelled"
        );
        return;
      }
      default: {
        transition(action, ACTION_BUTTONS[action].done);
      }
    }
  };

  return {
    busy,
    /** The action still running (publish saves first), for its spinner. */
    pendingAction: busy || isSubmitting ? running : null,
    /** A plain Save started: the spinner belongs to it, not to an action. */
    forgetAction: () => setRunning(null),
    // A new session has no state to change until it's saved.
    actions: session.id === null ? [] : availableActions(state),
    handleAction: runAction,
  };
};
