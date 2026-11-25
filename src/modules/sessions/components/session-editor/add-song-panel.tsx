"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import type { KeyboardEvent } from "react";
import { useForm } from "react-hook-form";

import { describedBy, FormField } from "@/components/form-field";
import { SongCover } from "@/components/song-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { searchDeezer } from "../../deezer";
import { manualSongSchema } from "../../schemas";
import type { ManualSongInput } from "../../schemas";
import type { AgendaSong, Song } from "../../types";

interface AddSongPanelProps {
  /** Songs agenda, most-voted first. */
  agenda: AgendaSong[];
  isOnSetlist: (songId: string) => boolean;
  onAdd: (song: Song) => void;
  disabled?: boolean;
}

interface SongPickRowProps {
  song: Song;
  detail: string;
  added: boolean;
  primary?: boolean;
  disabled?: boolean;
  onAdd: () => void;
}

const SongPickRow = ({
  song,
  detail,
  added,
  primary = false,
  disabled = false,
  onAdd,
}: SongPickRowProps) => (
  <li className="flex items-center gap-3 py-1.5">
    <SongCover coverUrl={song.coverUrl} size="sm" />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="type-heading-sm truncate">{song.title}</span>
      <span className="text-muted-foreground truncate text-xs">{detail}</span>
    </span>
    {added ? (
      <Badge variant="success">
        <Check aria-hidden />
        Added
      </Badge>
    ) : (
      <Button
        type="button"
        variant={primary ? "cta" : "outline"}
        size="sm"
        disabled={disabled}
        onClick={onAdd}
        aria-label={`Add ${song.title} by ${song.artist}`}
      >
        <Plus aria-hidden />
        Add
      </Button>
    )}
  </li>
);

/** Setlist builder source: songs agenda, Deezer search or manual entry (JAM-2). */
export const AddSongPanel = ({
  agenda,
  isOnSetlist,
  onAdd,
  disabled = false,
}: AddSongPanelProps) => {
  const [query, setQuery] = useState("");
  const results = searchDeezer(query);

  // Separate form without its own <form> element: it lives inside the
  // session form and HTML doesn't allow nested forms.
  const manual = useForm<ManualSongInput>({
    resolver: zodResolver(manualSongSchema),
    defaultValues: { title: "", artist: "" },
  });
  const manualErrors = manual.formState.errors;

  const handleAddManual = manual.handleSubmit((values) => {
    onAdd({ id: `new-${crypto.randomUUID()}`, ...values });
    manual.reset();
  });

  // Enter would submit the outer session form.
  const submitOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void handleAddManual();
    }
  };

  return (
    <Card>
      <CardHeader>
        <h2 className="type-heading-md">Add a song</h2>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="agenda">
          <TabsList>
            <TabsTrigger value="agenda">From song agenda</TabsTrigger>
            <TabsTrigger value="deezer">Search Deezer</TabsTrigger>
            <TabsTrigger value="manual">Add manually</TabsTrigger>
          </TabsList>

          <TabsContent value="agenda">
            <p className="text-muted-foreground text-xs">
              Suggestions sorted by votes (most-voted first). Songs already on
              the setlist are marked.
            </p>
            <ul className="flex flex-col">
              {agenda.map((song, index) => (
                <SongPickRow
                  key={song.id}
                  song={song}
                  detail={`${song.artist} · ${song.votes} votes`}
                  added={isOnSetlist(song.id)}
                  primary={index === 0}
                  disabled={disabled}
                  onAdd={() => onAdd(song)}
                />
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="deezer">
            <FormField id="deezer-search" label="Search Deezer">
              <Input
                id="deezer-search"
                type="search"
                placeholder="Song or artist"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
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
                {results.map((song, index) => (
                  <SongPickRow
                    key={song.id}
                    song={song}
                    detail={song.artist}
                    added={isOnSetlist(song.id)}
                    primary={index === 0}
                    disabled={disabled}
                    onAdd={() => onAdd(song)}
                  />
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="manual">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                id="manual-title"
                label="Song title"
                error={manualErrors.title?.message}
              >
                <Input
                  id="manual-title"
                  aria-invalid={Boolean(manualErrors.title)}
                  aria-describedby={describedBy("manual-title", {
                    error: !!manualErrors.title,
                  })}
                  onKeyDown={submitOnEnter}
                  {...manual.register("title")}
                />
              </FormField>
              <FormField
                id="manual-artist"
                label="Artist"
                error={manualErrors.artist?.message}
              >
                <Input
                  id="manual-artist"
                  aria-invalid={Boolean(manualErrors.artist)}
                  aria-describedby={describedBy("manual-artist", {
                    error: !!manualErrors.artist,
                  })}
                  onKeyDown={submitOnEnter}
                  {...manual.register("artist")}
                />
              </FormField>
            </div>
            <Button
              type="button"
              variant="cta"
              size="sm"
              className="self-start"
              disabled={disabled}
              onClick={handleAddManual}
            >
              <Plus aria-hidden />
              Add to setlist
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
