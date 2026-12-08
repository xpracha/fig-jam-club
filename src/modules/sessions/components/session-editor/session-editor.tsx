"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { Alert } from "@/components/ui/alert";

import { sessionFormSchema } from "../../schemas";
import type { SessionFormInput } from "../../schemas";
import { isEditable } from "../../state";
import type {
  AgendaSong,
  EditableSession,
  InstrumentCategory,
  SessionState,
} from "../../types";
import { AddSongDialog } from "./add-song-dialog";
import { ListenersCard } from "./listeners-card";
import { SessionDetailsFields } from "./session-details-fields";
import { SessionEditorHeader } from "./session-editor-header";
import { SetlistEditor } from "./setlist-editor";
import { SignOutConfirmDialog } from "./sign-out-confirm-dialog";
import { useSessionActions } from "./use-session-actions";
import { useSessionSave } from "./use-session-save";
import { useSetlist } from "./use-setlist";

interface SessionEditorProps {
  session: EditableSession;
  /** All club instruments; removed ones only label the slots that still use them. */
  instruments: InstrumentCategory[];
  agenda: AgendaSong[];
  /** Genres to choose from for a manually added song. */
  genres?: string[];
}

const toFormValues = (session: EditableSession): SessionFormInput => ({
  title: session.title,
  theme: session.theme,
  description: session.description,
  startsAt: session.startsAt,
  venue: session.venue,
  listenerCapacity: session.listenerCapacity,
  setlist: session.setlist.map(({ id, slots, ...song }) => ({
    source: "song" as const,
    songId: id,
    ...song,
    slots: slots.map(({ categoryId, capacity }) => ({ categoryId, capacity })),
  })),
});

/**
 * Create / edit a jam session (Figma: 04 Session editor). A session without
 * an id is new: saving creates it as a draft and opens it in the editor.
 */
export const SessionEditor = ({
  session,
  instruments,
  agenda,
  genres,
}: SessionEditorProps) => {
  const [state, setState] = useState<SessionState>(session.state);
  // Next keeps a visited page's client state (Activity): when the server
  // sends a different state (changed elsewhere), take it instead of the old one.
  const [serverState, setServerState] = useState(session.state);
  if (serverState !== session.state) {
    setServerState(session.state);
    setState(session.state);
  }
  const editable = isEditable(state);
  const published = session.id !== null && state !== "DRAFT";
  const form = useForm<SessionFormInput>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: toFormValues(session),
    disabled: !editable,
  });
  const setlist = useSetlist(form);
  const saving = useSessionSave(session, form, published);
  const stateActions = useSessionActions({
    session,
    state,
    onStateChange: setState,
    form,
    persist: saving.persist,
  });

  return (
    <FormProvider {...form}>
      <form
        onSubmit={(event) => {
          stateActions.forgetAction();
          void saving.handleSave(event);
        }}
        noValidate
        aria-labelledby="session-editor-heading"
        className="flex flex-col gap-6"
      >
        <SessionEditorHeader
          session={session}
          state={state}
          actions={stateActions.actions}
          busy={
            stateActions.busy || saving.saving || form.formState.isSubmitting
          }
          pending={
            stateActions.pendingAction ??
            (saving.saving || form.formState.isSubmitting ? "save" : null)
          }
          onAction={stateActions.handleAction}
        />

        {editable ? null : (
          <Alert variant="info">
            This session is {state === "FINISHED" ? "finished" : "cancelled"}{" "}
            and can no longer be edited.
          </Alert>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="flex flex-col gap-6">
            <SessionDetailsFields />
            <ListenersCard
              savedCapacity={session.listenerCapacity}
              registered={session.listenerCount}
              published={published}
              disabled={!editable}
            />
          </div>
          <div className="flex flex-col gap-6">
            <SetlistEditor
              items={setlist.items}
              instruments={instruments}
              onMove={setlist.handleMoveSong}
              onRemove={setlist.handleRemoveSong}
              onAddSlotsToAll={setlist.handleAddSlotsToAll}
              addSong={
                <AddSongDialog
                  agenda={agenda}
                  isOnSetlist={setlist.isOnSetlist}
                  onAdd={setlist.handleAddSong}
                  genres={genres}
                />
              }
              disabled={!editable}
              error={form.formState.errors.setlist?.root?.message}
            />
          </div>
        </div>
      </form>
      <SignOutConfirmDialog
        signOuts={saving.signOuts}
        onConfirm={saving.handleConfirm}
        onDismiss={saving.handleDismiss}
      />
    </FormProvider>
  );
};
