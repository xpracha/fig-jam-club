"use client";

// Building blocks for picking a song: a result row, the music catalog search and the
// manual entry form. The setlist builder (JAM-2) and the "Suggest a song"
// dialog (SONG-1, SONG-2) put them into their own tabs.

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { Check, Plus } from "lucide-react";
import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { useDebounce } from "use-debounce";

import { SongCover } from "@/components/song-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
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

import { catalogProvider } from "../catalog/provider";
import { catalogSearchQuery } from "../catalog/search-query";
import type { CatalogTrack } from "../catalog/types";
import { manualSongSchema } from "../schemas";
import type { ManualSongInput } from "../schemas";

interface SongPickRowProps {
  title: string;
  artist: string;
  /** Second line, e.g. "Artist · Album" or "Artist · 6 votes". */
  detail: string;
  coverUrl?: string | null;
  /** Already picked: shows `pickedLabel` instead of the button. */
  picked: boolean;
  /** "Add", "Suggest", … */
  actionLabel: string;
  /** "Added", "In agenda", … */
  pickedLabel: string;
  /** The first result gets the prominent button. */
  primary?: boolean;
  disabled?: boolean;
  onPick: () => void;
}

/** One song in a pick list: cover, title, detail and an action button. */
export const SongPickRow = ({
  title,
  artist,
  detail,
  coverUrl,
  picked,
  actionLabel,
  pickedLabel,
  primary = false,
  disabled = false,
  onPick,
}: SongPickRowProps) => (
  <li className="flex items-center gap-3 py-1.5">
    <SongCover coverUrl={coverUrl} size="sm" />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="type-heading-sm truncate">{title}</span>
      <span className="text-muted-foreground truncate text-xs">{detail}</span>
    </span>
    {picked ? (
      <Badge variant="success">
        <Check aria-hidden />
        {pickedLabel}
      </Badge>
    ) : (
      <Button
        type="button"
        variant={primary ? "cta" : "outline"}
        size="sm"
        disabled={disabled}
        onClick={onPick}
        aria-label={`${actionLabel} ${title} by ${artist}`}
      >
        <Plus aria-hidden />
        {actionLabel}
      </Button>
    )}
  </li>
);

/** What a search result shows instead of the defaults. */
export interface TrackNote {
  /** Added to the "Artist · Album" line, e.g. "Played Oct 7, 2026". */
  detail: string;
  /** Replaces `actionLabel`, e.g. "Suggest again". */
  actionLabel: string;
}

const noNote = (): TrackNote | null => null;

interface CatalogSearchProps {
  isPicked: (track: CatalogTrack) => boolean;
  onPick: (track: CatalogTrack) => void;
  actionLabel: string;
  /** Shown instead of the button on a picked track; may depend on the track. */
  pickedLabel: string | ((track: CatalogTrack) => string);
  /** A note for some tracks, e.g. played songs offered again (SONG-7). */
  noteFor?: (track: CatalogTrack) => TrackNote | null;
  disabled?: boolean;
}

/** How long typing must pause before the catalog is searched. */
const SEARCH_DELAY_MS = 300;

/** Search field + music catalog results as pick rows (SONG-1, JAM-2). */
export const CatalogSearch = ({
  isPicked,
  onPick,
  actionLabel,
  pickedLabel,
  noteFor = noNote,
  disabled = false,
}: CatalogSearchProps) => {
  const id = useId();
  const [query, setQuery] = useState("");
  const typed = query.trim();
  const [searched] = useDebounce(typed, SEARCH_DELAY_MS);
  const {
    data: results = [],
    isError,
    isFetching,
  } = useQuery(catalogSearchQuery(searched));
  // Still typing, or the results for the last text aren't here yet.
  const searching = typed !== "" && (typed !== searched || isFetching);

  return (
    <>
      <Field>
        <FieldLabel htmlFor={id}>Search {catalogProvider.name}</FieldLabel>
        <Input
          id={id}
          type="search"
          placeholder="Song or artist"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Enter would submit a form around the picker.
            if (event.key === "Enter") {
              event.preventDefault();
            }
          }}
        />
        {/* Credits the source of the song data. */}
        <FieldDescription>
          Search powered by {catalogProvider.name}
        </FieldDescription>
      </Field>
      <p
        aria-live="polite"
        // A failed search is an error, in the error red (#82).
        className={cn(
          "text-xs empty:hidden",
          isError && !searching ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {searchStatus({ typed, searched, searching, isError, results })}
      </p>
      {typed === "" ? null : (
        <ul className="flex flex-col" aria-label="Search results">
          {results.map((track, index) => {
            const note = noteFor(track);
            return (
              <SongPickRow
                key={track.externalId}
                title={track.title}
                artist={track.artist}
                detail={[track.artist, track.album, note?.detail ?? null]
                  .filter((part) => part !== null)
                  .join(" · ")}
                coverUrl={track.coverUrl}
                picked={isPicked(track)}
                actionLabel={note?.actionLabel ?? actionLabel}
                pickedLabel={
                  typeof pickedLabel === "function"
                    ? pickedLabel(track)
                    : pickedLabel
                }
                primary={index === 0}
                disabled={disabled}
                onPick={() => onPick(track)}
              />
            );
          })}
        </ul>
      )}
    </>
  );
};

// searchStatus — the line under the search field: searching, failed or nothing found
const searchStatus = ({
  typed,
  searched,
  searching,
  isError,
  results,
}: {
  typed: string;
  searched: string;
  searching: boolean;
  isError: boolean;
  results: CatalogTrack[];
}) => {
  if (typed === "") {
    return null;
  }
  if (searching) {
    return "Searching…";
  }
  if (isError) {
    return `${catalogProvider.name} can’t be searched right now. Add the song manually instead.`;
  }
  if (results.length === 0) {
    return `Nothing found for “${searched}”.`;
  }
  return null;
};

const NO_GENRES: string[] = [];

const EMPTY_SONG: ManualSongInput = {
  title: "",
  artist: "",
  link: "",
  genre: "",
};

interface ManualSongFormProps {
  /** Return `false` to keep the values (e.g. the server refused them). */
  onSubmit: (values: ManualSongInput) => unknown;
  submitLabel: string;
  /** Also ask for the optional link and genre (song suggestions, SONG-2). */
  withDetails?: boolean;
  /** Genres to choose from (the ones already in the catalogue). */
  genres?: string[];
  disabled?: boolean;
}

/**
 * Title + artist (+ link and genre) entered by hand. It has no <form> of its
 * own so it can sit inside the session form (HTML doesn't allow nested forms);
 * Enter in a field submits it.
 */
export const ManualSongForm = ({
  onSubmit,
  submitLabel,
  withDetails = false,
  genres = NO_GENRES,
  disabled = false,
}: ManualSongFormProps) => {
  const id = useId();
  const ids = {
    title: `${id}-title`,
    artist: `${id}-artist`,
    link: `${id}-link`,
    genre: `${id}-genre`,
  };

  const form = useForm<ManualSongInput>({
    resolver: zodResolver(manualSongSchema),
    defaultValues: EMPTY_SONG,
  });

  const submit = form.handleSubmit(async (values) => {
    if ((await onSubmit(values)) !== false) {
      form.reset(EMPTY_SONG);
    }
  });

  const submitOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          name="title"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={ids.title}>Song title</FieldLabel>
              <Input
                {...field}
                id={ids.title}
                aria-invalid={fieldState.invalid}
                onKeyDown={submitOnEnter}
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
              <FieldLabel htmlFor={ids.artist}>Artist</FieldLabel>
              <Input
                {...field}
                id={ids.artist}
                aria-invalid={fieldState.invalid}
                onKeyDown={submitOnEnter}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {withDetails ? (
          <>
            <Controller
              name="genre"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={ids.genre}>Genre (optional)</FieldLabel>
                  {/* A Select, not free text, so the genre filter stays tidy. */}
                  <Select
                    value={field.value === "" ? null : field.value}
                    onValueChange={(value) => field.onChange(value ?? "")}
                  >
                    <SelectTrigger
                      id={ids.genre}
                      ref={field.ref}
                      onBlur={() => field.onBlur()}
                      aria-invalid={fieldState.invalid}
                    >
                      <SelectValue placeholder="No genre" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>No genre</SelectItem>
                      {genres.map((genre) => (
                        <SelectItem key={genre} value={genre}>
                          {genre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="link"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={ids.link}>Link (optional)</FieldLabel>
                  <Input
                    {...field}
                    id={ids.link}
                    type="url"
                    inputMode="url"
                    placeholder="https://…"
                    aria-invalid={fieldState.invalid}
                    onKeyDown={submitOnEnter}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </>
        ) : null}
      </div>
      <Button
        type="button"
        variant="cta"
        size="sm"
        className="self-start"
        disabled={disabled || form.formState.isSubmitting}
        onClick={() => {
          void submit();
        }}
      >
        <Plus aria-hidden />
        {submitLabel}
      </Button>
    </>
  );
};
