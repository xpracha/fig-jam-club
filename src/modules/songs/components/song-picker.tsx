"use client";

// Building blocks for picking a song: a result row, the Deezer search and the
// manual entry form. The setlist builder (JAM-2) and the "Suggest a song"
// dialog (SONG-1, SONG-2) put them into their own tabs.

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Plus } from "lucide-react";
import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { Controller, useForm } from "react-hook-form";

import { describedBy, FormField } from "@/components/form-field";
import { SongCover } from "@/components/song-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { searchDeezer } from "../deezer";
import type { DeezerTrack } from "../deezer";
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

interface DeezerSearchProps {
  isPicked: (track: DeezerTrack) => boolean;
  onPick: (track: DeezerTrack) => void;
  actionLabel: string;
  pickedLabel: string;
  disabled?: boolean;
}

/** Search field + Deezer results as pick rows (SONG-1, JAM-2). */
export const DeezerSearch = ({
  isPicked,
  onPick,
  actionLabel,
  pickedLabel,
  disabled = false,
}: DeezerSearchProps) => {
  const id = useId();
  const [query, setQuery] = useState("");
  const results = searchDeezer(query);

  return (
    <>
      <FormField id={id} label="Search Deezer">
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
      </FormField>
      {query.trim() && results.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          Nothing found for “{query.trim()}”.
        </p>
      ) : (
        <ul className="flex flex-col" aria-label="Search results">
          {results.map((track, index) => (
            <SongPickRow
              key={track.deezerId}
              title={track.title}
              artist={track.artist}
              detail={[track.artist, track.album]
                .filter((part) => part !== null)
                .join(" · ")}
              coverUrl={track.coverUrl}
              picked={isPicked(track)}
              actionLabel={actionLabel}
              pickedLabel={pickedLabel}
              primary={index === 0}
              disabled={disabled}
              onPick={() => onPick(track)}
            />
          ))}
        </ul>
      )}
    </>
  );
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
  const { errors } = form.formState;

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

  const fieldProps = (name: keyof ManualSongInput) => ({
    id: ids[name],
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": describedBy(ids[name], { error: !!errors[name] }),
    onKeyDown: submitOnEnter,
    ...form.register(name),
  });

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          id={ids.title}
          label="Song title"
          error={errors.title?.message}
        >
          <Input {...fieldProps("title")} />
        </FormField>
        <FormField
          id={ids.artist}
          label="Artist"
          error={errors.artist?.message}
        >
          <Input {...fieldProps("artist")} />
        </FormField>
        {withDetails ? (
          <>
            <FormField
              id={ids.genre}
              label="Genre (optional)"
              error={errors.genre?.message}
            >
              {/* A Select, not free text, so the genre filter stays tidy. */}
              <Controller
                control={form.control}
                name="genre"
                render={({ field }) => (
                  <Select
                    value={field.value === "" ? null : field.value}
                    onValueChange={(value) => field.onChange(value ?? "")}
                  >
                    <SelectTrigger
                      id={ids.genre}
                      ref={field.ref}
                      onBlur={() => field.onBlur()}
                      aria-invalid={Boolean(errors.genre)}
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
                )}
              />
            </FormField>
            <FormField
              id={ids.link}
              label="Link (optional)"
              error={errors.link?.message}
            >
              <Input
                {...fieldProps("link")}
                type="url"
                inputMode="url"
                placeholder="https://…"
              />
            </FormField>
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
