"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { FieldPath } from "react-hook-form";
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { toast } from "sonner";

import { PageBreadcrumbs } from "@/components/page-breadcrumbs";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import {
  changeSessionStateAction,
  createSessionAction,
  updateSessionAction,
} from "../../actions";
import { isOnSetlist as isSongOnSetlist, withSlots } from "../../lib/setlist";
import { countSignOuts, formatSignOuts } from "../../lib/sign-outs";
import { MY_SESSIONS_HREF, sessionEditHref, sessionHref } from "../../routes";
import { sessionFormSchema, toSetlistSong } from "../../schemas";
import type {
  SessionFormInput,
  SetlistSlotInput,
  SetlistSongPick,
} from "../../schemas";
import {
  availableActions,
  hasStarted,
  isEditable,
  nextState,
} from "../../state";
import type { SessionAction } from "../../state";
import type {
  AgendaSong,
  EditableSession,
  InstrumentCategory,
  SessionState,
} from "../../types";
import { SessionStateBadge } from "../session-state-badge";
import { AddSongDialog } from "./add-song-dialog";
import { CancelSessionButton } from "./cancel-session-button";
import { ListenersCard } from "./listeners-card";
import { SessionDetailsFields } from "./session-details-fields";
import { SetlistEditor } from "./setlist-editor";

interface SessionEditorProps {
  session: EditableSession;
  /** All club instruments; removed ones only label the slots that still use them. */
  instruments: InstrumentCategory[];
  agenda: AgendaSong[];
  /** Genres to choose from for a manually added song. */
  genres?: string[];
}

const ACTION_BUTTONS: Record<
  Exclude<SessionAction, "cancel">,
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
  const router = useRouter();
  const [state, setState] = useState<SessionState>(session.state);
  // useTransition resets the pending state even when the action throws.
  const [busy, startChange] = useTransition();
  const editable = isEditable(state);
  const isNew = session.id === null;
  const published = !isNew && state !== "DRAFT";
  // A save that would sign people out, waiting for the manager to confirm.
  const [unconfirmed, setUnconfirmed] = useState<{
    values: SessionFormInput;
    who: string;
  } | null>(null);
  const form = useForm<SessionFormInput>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: toFormValues(session),
    disabled: !editable,
  });
  const setlist = useFieldArray({
    control: form.control,
    name: "setlist",
  });

  // `fields[].id` is react-hook-form's row key, not the song's.
  const isOnSetlist = (song: SetlistSongPick) =>
    isSongOnSetlist(setlist.fields.map(toSetlistSong), toSetlistSong(song));

  const addSong = (song: SetlistSongPick) => {
    if (isOnSetlist(song)) {
      return;
    }
    setlist.append({ ...song, slots: [] });
    toast.success(`${song.title} added to the setlist`);
  };

  const removeSong = (index: number) => {
    const title = form.getValues(`setlist.${index}.title`);
    setlist.remove(index);
    toast.info(`${title} removed from the setlist`);
  };

  // addSlotsToAll — gives every setlist song the slots it lacks (JAM-10)
  const addSlotsToAll = (added: SetlistSlotInput[]) => {
    const songs = form.getValues("setlist");
    for (const [index, item] of songs.entries()) {
      form.setValue(`setlist.${index}.slots`, withSlots(item.slots, added), {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
    toast.success(
      `Slots added to ${songs.length} ${songs.length === 1 ? "song" : "songs"}`
    );
  };

  // persist — saves the form on the server; false when it was refused
  const persist = async (values: SessionFormInput): Promise<boolean> => {
    const result = session.id
      ? await updateSessionAction(session.id, values)
      : await createSessionAction(values);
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

  // A published session asks first when the save signs people out (JAM-8, LIST-2).
  const save = form.handleSubmit(async (values) => {
    const who = published
      ? formatSignOuts(countSignOuts(session, values))
      : null;
    if (who) {
      setUnconfirmed({ values, who });
      return;
    }
    await saveNow(values);
  });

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
        setState(result.state);
      } catch {
        toast.error("The change couldn't be saved. Try again.");
      }
    });
  };

  const runAction = (action: SessionAction) => {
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

  // A new session has no state to change until it's saved.
  const actions = isNew ? [] : availableActions(state);
  const forwardActions = actions.filter(
    (a): a is Exclude<SessionAction, "cancel"> => a !== "cancel"
  );
  const title =
    useWatch({ control: form.control, name: "title" }) || session.title;

  return (
    <FormProvider {...form}>
      <form
        onSubmit={save}
        noValidate
        aria-labelledby="session-editor-heading"
        className="flex flex-col gap-6"
      >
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
                {isNew ? "New session" : "Edit session"}
              </h1>
              <SessionStateBadge state={state} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {actions.includes("cancel") ? (
              <CancelSessionButton
                title={session.title}
                isDraft={state === "DRAFT"}
                disabled={busy}
                onConfirm={() => runAction("cancel")}
              />
            ) : null}
            {editable ? (
              <Button
                type="submit"
                variant="outline"
                disabled={form.formState.isSubmitting || busy}
              >
                Save
              </Button>
            ) : null}
            {forwardActions.map((action) => (
              <Button
                key={action}
                type="button"
                variant={ACTION_BUTTONS[action].variant}
                disabled={busy || form.formState.isSubmitting}
                onClick={() => runAction(action)}
              >
                {ACTION_BUTTONS[action].label}
              </Button>
            ))}
          </div>
        </div>

        {editable ? null : (
          <p className="rounded-card edge border-border bg-muted p-4 text-sm">
            This session is {state === "FINISHED" ? "finished" : "cancelled"}{" "}
            and can no longer be edited.
          </p>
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
              items={setlist.fields}
              instruments={instruments}
              onMove={(from, to) => setlist.move(from, to)}
              onRemove={removeSong}
              onAddSlotsToAll={addSlotsToAll}
              addSong={
                <AddSongDialog
                  agenda={agenda}
                  isOnSetlist={isOnSetlist}
                  onAdd={addSong}
                  genres={genres}
                />
              }
              disabled={!editable}
              error={form.formState.errors.setlist?.root?.message}
            />
          </div>
        </div>
      </form>
      <AlertDialog
        open={unconfirmed !== null}
        onOpenChange={(open) => {
          if (!open) {
            setUnconfirmed(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Sign people out?</AlertDialogTitle>
          <AlertDialogDescription>
            Saving will sign out {unconfirmed?.who}: their songs, slots or
            places are removed or lowered. Players are notified by email.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogClose
              render={<Button type="button" variant="outline" />}
            >
              Keep editing
            </AlertDialogClose>
            <AlertDialogClose
              render={<Button type="button" variant="destructive" />}
              onClick={() => {
                if (unconfirmed) {
                  const { values } = unconfirmed;
                  startChange(() => saveNow(values));
                }
              }}
            >
              Save and sign out
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FormProvider>
  );
};
