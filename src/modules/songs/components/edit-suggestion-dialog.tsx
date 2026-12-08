"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { editSuggestionAction } from "../actions";
import { catalogProvider } from "../catalog/provider";
import { manualSongSchema } from "../schemas";
import type { ManualSongInput } from "../schemas";
import type { SongSuggestion } from "../types";

/** What the dialog shows and edits of a suggestion. */
export type EditableSuggestion = Pick<
  SongSuggestion,
  "id" | "title" | "artist" | "genre" | "link" | "fromCatalog"
>;

interface EditSuggestionFormProps {
  song: EditableSuggestion;
  genres: string[];
  onSaved: () => void;
}

// EditSuggestionForm — the dialog's fields; mounted on every opening, so it
// starts from the song as it is now
const EditSuggestionForm = ({
  song,
  genres,
  onSaved,
}: EditSuggestionFormProps) => {
  const id = useId();
  const form = useForm<ManualSongInput>({
    resolver: zodResolver(manualSongSchema),
    defaultValues: {
      title: song.title,
      artist: song.artist,
      genre: song.genre ?? "",
      link: song.link ?? "",
    },
  });
  // A catalog song keeps the track's title and artist (SONG-9, see editSuggestion).
  const locked = song.fromCatalog;
  // The song's own genre stays selectable even if no other song has it.
  const genreOptions =
    song.genre === null || genres.includes(song.genre)
      ? genres
      : [...genres, song.genre].toSorted((a, b) => a.localeCompare(b));

  const save = form.handleSubmit(async (values) => {
    const result = await editSuggestionAction({ ...values, songId: song.id });
    if (result.ok) {
      toast.success(`Saved “${locked ? song.title : values.title}”`);
      onSaved();
    } else {
      toast.error(result.error);
    }
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        void save(event);
      }}
    >
      <FieldGroup>
        <Controller
          name="title"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={`${id}-title`}>Song title</FieldLabel>
              <Input
                {...field}
                id={`${id}-title`}
                disabled={locked}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="artist"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={`${id}-artist`}>Artist</FieldLabel>
              <Input
                {...field}
                id={`${id}-artist`}
                disabled={locked}
                aria-invalid={fieldState.invalid}
              />
              {locked ? (
                <FieldDescription>
                  Title and artist come from {catalogProvider.name}.
                </FieldDescription>
              ) : null}
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="genre"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={`${id}-genre`}>Genre (optional)</FieldLabel>
              {/* A Select, as in the manual form, so the genre filter stays tidy. */}
              <Select
                value={field.value === "" ? null : field.value}
                onValueChange={(value) => field.onChange(value ?? "")}
              >
                <SelectTrigger
                  id={`${id}-genre`}
                  ref={field.ref}
                  onBlur={() => field.onBlur()}
                  aria-invalid={fieldState.invalid}
                >
                  <SelectValue placeholder="No genre" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>No genre</SelectItem>
                  {genreOptions.map((genre) => (
                    <SelectItem key={genre} value={genre}>
                      {genre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {locked ? null : (
          <Controller
            name="link"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={`${id}-link`}>Link (optional)</FieldLabel>
                <Input
                  {...field}
                  id={`${id}-link`}
                  type="url"
                  inputMode="url"
                  placeholder="https://…"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        )}
      </FieldGroup>
      <div className="flex justify-end gap-2">
        <DialogClose render={<Button type="button" variant="ghost" />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          Save
        </Button>
      </div>
    </form>
  );
};

interface EditSuggestionDialogProps {
  song: EditableSuggestion;
  /** Known genres to choose from. */
  genres: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// EditSuggestionDialog — a manager corrects a suggested song's details
// (SONG-9). Opened from the suggestion's menu, so it is controlled.
export const EditSuggestionDialog = ({
  song,
  genres,
  open,
  onOpenChange,
}: EditSuggestionDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent>
      <DialogTitle>Edit “{song.title}”</DialogTitle>
      <DialogDescription>
        {song.fromCatalog
          ? `Found on ${catalogProvider.name}: only the genre can be changed.`
          : "Correct the song's details. Its votes stay."}
      </DialogDescription>
      <EditSuggestionForm
        song={song}
        genres={genres}
        onSaved={() => onOpenChange(false)}
      />
    </DialogContent>
  </Dialog>
);
