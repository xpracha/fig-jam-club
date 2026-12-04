"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { toast } from "sonner";

import { PageBreadcrumbs } from "@/components/page-breadcrumbs";
import { Button } from "@/components/ui/button";

import { isOnSetlist as isSongOnSetlist } from "../../lib/setlist";
import { sessionHref } from "../../routes";
import { sessionFormSchema } from "../../schemas";
import type { SessionFormInput } from "../../schemas";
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
  Instrument,
  SessionState,
  Song,
} from "../../types";
import { SessionStateBadge } from "../session-state-badge";
import { AddSongPanel } from "./add-song-panel";
import { OfferedInstrumentsField } from "./offered-instruments-field";
import { SessionDetailsFields } from "./session-details-fields";
import { SetlistEditor } from "./setlist-editor";

interface SessionEditorProps {
  session: EditableSession;
  /** All club instruments; removed ones show only if the session offers them. */
  instruments: Instrument[];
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
  instrumentIds: session.instrumentIds,
  setlist: session.setlist.map(({ id, ...song }) => ({ songId: id, ...song })),
});

/**
 * Create / edit a jam session (Figma: 04 Session editor). Saving and state
 * changes only update local state for now (mocked data); later they call
 * server actions with the same `sessionFormSchema`.
 */
export const SessionEditor = ({
  session,
  instruments,
  agenda,
  genres,
}: SessionEditorProps) => {
  const [state, setState] = useState<SessionState>(session.state);
  const editable = isEditable(state);
  // Business rule 7: a removed instrument can't be newly offered, but one the
  // session already offers stays listed so it can still be unticked.
  const offerable = instruments.filter(
    (i) => i.active || session.instrumentIds.includes(i.id)
  );

  const form = useForm<SessionFormInput>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: toFormValues(session),
    disabled: !editable,
  });
  const setlist = useFieldArray({
    control: form.control,
    name: "setlist",
  });

  // `fields[].id` is react-hook-form's row key, so compare by `songId`.
  const isOnSetlist = (song: Song) =>
    isSongOnSetlist(
      setlist.fields.map(({ songId, title, artist }) => ({
        id: songId,
        title,
        artist,
      })),
      song
    );

  const addSong = (song: Song) => {
    if (isOnSetlist(song)) {
      return;
    }
    const { id, ...rest } = song;
    // One slot per offered instrument by default (JAM-3).
    const slotCount = form.getValues("instrumentIds").length;
    setlist.append({ songId: id, ...rest, slotCount });
    toast.success(`${song.title} added to the setlist`);
  };

  const removeSong = (index: number) => {
    const title = form.getValues(`setlist.${index}.title`);
    setlist.remove(index);
    toast(`${title} removed from the setlist`);
  };

  const save = form.handleSubmit((values) => {
    form.reset(values);
    toast.success("Session saved");
  });

  const transition = (action: SessionAction, done: string) => {
    const next = nextState(state, action);
    if (next) {
      setState(next);
      toast.success(done);
    }
  };

  const runAction = (action: SessionAction) => {
    switch (action) {
      case "publish": {
        // Publishing saves first, so an invalid session can't go public.
        void form.handleSubmit((values) => {
          form.reset(values);
          transition("publish", ACTION_BUTTONS.publish.done);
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

  const actions = availableActions(state);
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
              items={[
                { label: "Sessions", href: "/sessions" },
                { label: title, href: sessionHref(session.id) },
                { label: "Edit" },
              ]}
            />
            <div className="flex flex-wrap items-center gap-3">
              <h1 id="session-editor-heading" className="type-heading-xl">
                Edit session
              </h1>
              <SessionStateBadge state={state} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {actions.includes("cancel") ? (
              <Button
                type="button"
                variant="destructive"
                onClick={() => runAction("cancel")}
              >
                {state === "DRAFT" ? "Delete draft" : "Cancel session"}
              </Button>
            ) : null}
            {editable ? (
              <Button
                type="submit"
                variant="outline"
                disabled={form.formState.isSubmitting}
              >
                Save
              </Button>
            ) : null}
            {forwardActions.map((action) => (
              <Button
                key={action}
                type="button"
                variant={ACTION_BUTTONS[action].variant}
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

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="flex flex-col gap-6">
            <SessionDetailsFields />
            <OfferedInstrumentsField instruments={offerable} />
          </div>
          <div className="flex flex-col gap-6">
            {editable ? (
              <AddSongPanel
                agenda={agenda}
                isOnSetlist={isOnSetlist}
                onAdd={addSong}
                genres={genres}
              />
            ) : null}
            <SetlistEditor
              items={setlist.fields}
              onMove={(from, to) => setlist.move(from, to)}
              onRemove={removeSong}
              disabled={!editable}
              error={form.formState.errors.setlist?.root?.message}
            />
          </div>
        </div>
      </form>
    </FormProvider>
  );
};
