"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DeezerSearch,
  ManualSongForm,
  SongPickRow,
} from "@/modules/songs/components/song-picker";
import type { DeezerTrack } from "@/modules/songs/deezer";

import type { AgendaSong, Song } from "../../types";

interface AddSongPanelProps {
  /** Songs agenda, most-voted first. */
  agenda: AgendaSong[];
  isOnSetlist: (songId: string) => boolean;
  onAdd: (song: Song) => void;
  /** Genres to choose from for a manually added song. */
  genres?: string[];
  disabled?: boolean;
}

// Setlist songs found on Deezer keep a stable id until the session is saved.
const fromDeezer = ({
  deezerId,
  title,
  artist,
  coverUrl,
  genre,
}: DeezerTrack): Song => ({
  id: `deezer-${deezerId}`,
  title,
  artist,
  coverUrl: coverUrl ?? undefined,
  genre: genre ?? undefined,
});

/** Setlist builder source: songs agenda, Deezer search or manual entry (JAM-2). */
export const AddSongPanel = ({
  agenda,
  isOnSetlist,
  onAdd,
  genres,
  disabled = false,
}: AddSongPanelProps) => (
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
            Suggestions sorted by votes (most-voted first). Songs already on the
            setlist are marked.
          </p>
          <ul className="flex flex-col">
            {agenda.map((song, index) => (
              <SongPickRow
                key={song.id}
                title={song.title}
                artist={song.artist}
                detail={`${song.artist} · ${song.votes} votes`}
                coverUrl={song.coverUrl}
                picked={isOnSetlist(song.id)}
                actionLabel="Add"
                pickedLabel="Added"
                primary={index === 0}
                disabled={disabled}
                onPick={() => onAdd(song)}
              />
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="deezer">
          <DeezerSearch
            isPicked={(track) => isOnSetlist(fromDeezer(track).id)}
            onPick={(track) => onAdd(fromDeezer(track))}
            actionLabel="Add"
            pickedLabel="Added"
            disabled={disabled}
          />
        </TabsContent>

        <TabsContent value="manual">
          <ManualSongForm
            withDetails
            genres={genres}
            submitLabel="Add to setlist"
            disabled={disabled}
            onSubmit={(values) =>
              onAdd({ id: `new-${crypto.randomUUID()}`, ...values })
            }
          />
        </TabsContent>
      </Tabs>
    </CardContent>
  </Card>
);
