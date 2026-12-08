"use client";

import { useState } from "react";

import { paginate } from "@/components/pagination/paginate";
import { Pagination } from "@/components/pagination/pagination";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { catalogProvider } from "@/modules/songs/catalog/provider";
import type { CatalogTrack } from "@/modules/songs/catalog/types";
import {
  CatalogSearch,
  ManualSongForm,
  SongPickRow,
} from "@/modules/songs/components/song-picker";

import type { SetlistSongPick } from "../../schemas";
import type { AgendaSong } from "../../types";

interface AddSongPanelProps {
  /** Songs agenda, most-voted first. */
  agenda: AgendaSong[];
  isOnSetlist: (song: SetlistSongPick) => boolean;
  onAdd: (song: SetlistSongPick) => void;
  /** Genres to choose from for a manually added song. */
  genres?: string[];
  disabled?: boolean;
}

// fromAgenda — an agenda song: the club already has it
const fromAgenda = ({
  id,
  title,
  artist,
  coverUrl,
  genre,
  link,
  externalId,
}: AgendaSong): SetlistSongPick => ({
  source: "song",
  songId: id,
  externalId,
  title,
  artist,
  coverUrl,
  genre,
  link,
});

// fromCatalog — a music catalog track; the server looks it up again on save (NFR-2)
const fromCatalog = ({
  externalId,
  title,
  artist,
  coverUrl,
  genre,
}: CatalogTrack): SetlistSongPick => ({
  source: "catalog",
  externalId,
  title,
  artist,
  coverUrl: coverUrl ?? undefined,
  genre: genre ?? undefined,
});

const AGENDA_PAGE_SIZE = 10;

// AgendaPicker — the agenda's suggestions, 10 per page (#95)
const AgendaPicker = ({
  agenda,
  isOnSetlist,
  onAdd,
  disabled,
}: Required<Omit<AddSongPanelProps, "genres">>) => {
  const [page, setPage] = useState(1);
  const shown = paginate(agenda, page, AGENDA_PAGE_SIZE);
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col">
        {shown.items.map((song) => (
          <SongPickRow
            key={song.id}
            title={song.title}
            artist={song.artist}
            detail={`${song.artist} · ${song.votes} votes`}
            coverUrl={song.coverUrl}
            picked={isOnSetlist(fromAgenda(song))}
            actionLabel="Add"
            pickedLabel="Added"
            disabled={disabled}
            onPick={() => onAdd(fromAgenda(song))}
          />
        ))}
      </ul>
      <Pagination
        page={shown.page}
        pageCount={shown.pageCount}
        onPageChange={setPage}
      />
    </div>
  );
};

/** Setlist builder source: songs agenda, music catalog search or manual entry (JAM-2). */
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
          <TabsTrigger value="catalog">
            Search {catalogProvider.name}
          </TabsTrigger>
          <TabsTrigger value="manual">Add manually</TabsTrigger>
        </TabsList>

        <TabsContent value="agenda">
          <p className="text-muted-foreground text-xs">
            Suggestions sorted by votes (most-voted first). Songs already on the
            setlist are marked.
          </p>
          <AgendaPicker
            agenda={agenda}
            isOnSetlist={isOnSetlist}
            onAdd={onAdd}
            disabled={disabled}
          />
        </TabsContent>

        <TabsContent value="catalog">
          <CatalogSearch
            isPicked={(track) => isOnSetlist(fromCatalog(track))}
            onPick={(track) => onAdd(fromCatalog(track))}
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
            onSubmit={(values) => onAdd({ source: "manual", ...values })}
          />
        </TabsContent>
      </Tabs>
    </CardContent>
  </Card>
);
