"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { Controller, useForm, useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { songDetailsSchema } from "../../schemas";
import type { SessionFormInput, SongDetailsInput } from "../../schemas";

interface EditSongDialogProps {
  /** The song's index in the form's setlist. */
  index: number;
  songTitle: string;
  disabled?: boolean;
}

/**
 * "Edit" on a setlist song: its key and tempo (JAM-5). Changes only the form;
 * they are saved with the session.
 */
export const EditSongDialog = ({
  index,
  songTitle,
  disabled = false,
}: EditSongDialogProps) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const session = useFormContext<SessionFormInput>();
  const form = useForm<SongDetailsInput>({
    resolver: zodResolver(songDetailsSchema),
    defaultValues: { songKey: "", bpm: "" },
  });

  const changeOpen = (next: boolean) => {
    if (next) {
      const item = session.getValues(`setlist.${index}`);
      form.reset({
        songKey: item.songKey ?? "",
        bpm: item.bpm === undefined ? "" : String(item.bpm),
      });
    }
    setOpen(next);
  };

  const apply = form.handleSubmit(({ songKey, bpm }) => {
    const options = { shouldDirty: true } as const;
    session.setValue(`setlist.${index}.songKey`, songKey || undefined, options);
    session.setValue(
      `setlist.${index}.bpm`,
      bpm === "" ? undefined : Number(bpm),
      options
    );
    setOpen(false);
  });

  const applyOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void apply();
    }
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            aria-label={`Edit ${songTitle}`}
          />
        }
      >
        <Pencil aria-hidden />
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Edit {songTitle}</DialogTitle>
        <DialogDescription>
          The key and tempo the band plays it in. Both are optional.
        </DialogDescription>
        {/* No <form>: the dialog's markup sits inside the session form. */}
        <FieldGroup className="grid sm:grid-cols-2">
          <Controller
            name="songKey"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={`${id}-key`}>Key</FieldLabel>
                <Input
                  {...field}
                  id={`${id}-key`}
                  placeholder="e.g. Am"
                  autoComplete="off"
                  aria-invalid={fieldState.invalid}
                  onKeyDown={applyOnEnter}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <Controller
            name="bpm"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={`${id}-bpm`}>Tempo (BPM)</FieldLabel>
                <Input
                  {...field}
                  id={`${id}-bpm`}
                  inputMode="numeric"
                  placeholder="e.g. 120"
                  autoComplete="off"
                  aria-invalid={fieldState.invalid}
                  onKeyDown={applyOnEnter}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="ghost" />}>
            Cancel
          </DialogClose>
          <Button
            type="button"
            onClick={() => {
              void apply();
            }}
          >
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
