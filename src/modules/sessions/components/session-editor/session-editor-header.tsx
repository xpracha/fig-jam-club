"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { PageBreadcrumbs } from "@/components/page-breadcrumbs";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import { MY_SESSIONS_HREF, sessionHref } from "../../routes";
import type { SessionFormInput } from "../../schemas";
import { isEditable } from "../../state";
import type { SessionAction } from "../../state";
import type { EditableSession, SessionState } from "../../types";
import { SessionStatusBadge } from "../session-status-badge";
import { CancelSessionButton } from "./cancel-session-button";
import { ACTION_BUTTONS } from "./use-session-actions";
import type { ForwardAction } from "./use-session-actions";

interface SessionEditorHeaderProps {
  session: EditableSession;
  state: SessionState;
  /** The state changes on offer now. */
  actions: SessionAction[];
  /** A save or a state change is running. */
  busy: boolean;
  /** What is running, so its button shows a spinner. */
  pending?: SessionAction | "save" | null;
  onAction: (action: SessionAction) => void;
}

// SessionEditorHeader — breadcrumbs, heading, state and the editor's buttons
export const SessionEditorHeader = ({
  session,
  state,
  actions,
  busy,
  pending = null,
  onAction,
}: SessionEditorHeaderProps) => {
  const { control } = useFormContext<SessionFormInput>();
  const title = useWatch({ control, name: "title" }) || session.title;
  const forwardActions = actions.filter(
    (a): a is ForwardAction => a !== "cancel"
  );

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <PageBreadcrumbs
          items={
            session.id
              ? [
                  { label: "My sessions", href: MY_SESSIONS_HREF },
                  { label: title, href: sessionHref(session.id) },
                  { label: "Edit" },
                ]
              : [
                  { label: "My sessions", href: MY_SESSIONS_HREF },
                  { label: "New session" },
                ]
          }
        />
        <div className="flex flex-wrap items-center gap-3">
          <h1 id="session-editor-heading" className="type-heading-xl">
            {session.id ? "Edit session" : "New session"}
          </h1>
          <SessionStatusBadge status={state} variant="long" raised />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {actions.includes("cancel") ? (
          <CancelSessionButton
            title={session.title}
            isDraft={state === "DRAFT"}
            disabled={busy}
            onConfirm={() => onAction("cancel")}
          />
        ) : null}
        {isEditable(state) ? (
          <Button type="submit" variant="outline" disabled={busy}>
            {pending === "save" ? (
              <Spinner aria-hidden data-icon="inline-start" />
            ) : null}
            Save
          </Button>
        ) : null}
        {forwardActions.map((action) => (
          <Button
            key={action}
            type="button"
            variant={ACTION_BUTTONS[action].variant}
            disabled={busy}
            onClick={() => onAction(action)}
          >
            {pending === action ? (
              <Spinner aria-hidden data-icon="inline-start" />
            ) : null}
            {ACTION_BUTTONS[action].label}
          </Button>
        ))}
      </div>
    </div>
  );
};
