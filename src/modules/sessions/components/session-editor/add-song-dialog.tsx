"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { paginate } from "@/components/pagination/paginate";
import { Pagination } from "@/components/pagination/pagination";
import { Button } from "@/components/ui/button";
import { catalogProvider } from "@/modules/songs/catalog/provider";
import type { CatalogTrack } from "@/modules/songs/catalog/types";
import {
  CatalogSearch,
  ManualSongForm,
  SongPickRow,
} from "@/modules/songs/components/song-picker";
import { SongPickerDialog } from "@/modules/songs/components/song-picker-dialog";

import { AGENDA_PAGE_SIZE } from "../../constants";
import type { SetlistSongPick } from "../../schemas";
import type { AgendaSong } from "../../types";

interface AddSongDialogProps {
  /** Songs agenda, most-voted first. */
  agenda: AgendaSong[];
  isOnSetlist: (song: SetlistSongPick) => boolean;
  /** False when the song was refused, e.g. as a duplicate. */
  onAdd: (song: SetlistSongPick) => boolean;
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

// AgendaPicker — the agenda's suggestions, 10 per page (#95)
const AgendaPicker = ({
  agenda,
  isOnSetlist,
  onAdd,
  disabled,
}: Required<Omit<AddSongDialogProps, "genres">>) => {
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

/**
 * "Add song" button of the setlist: a dialog with the songs agenda, music
 * catalog search and manual entry (JAM-2). It stays open, so several songs
 * can be added in a row; they are saved with the session.
 */
export const AddSongDialog = ({
  agenda,
  isOnSetlist,
  onAdd,
  genres,
  disabled = false,
}: AddSongDialogProps) => {
  const [open, setOpen] = useState(false);
  return (
    <SongPickerDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button type="button" variant="cta" size="sm" disabled={disabled} />
      }
      triggerContent={
        <>
          <Plus aria-hidden data-icon="inline-start" />
          Add song
        </>
      }
      title="Add a song"
      description="Added songs show on the setlist; they are saved with the session."
      tabs={[
        {
          value: "agenda",
          label: "From song agenda",
          content: (
            <>
              <p className="text-muted-foreground text-xs">
                Suggestions sorted by votes (most-voted first). Songs already on
                the setlist are marked.
              </p>
              <AgendaPicker
                agenda={agenda}
                isOnSetlist={isOnSetlist}
                onAdd={onAdd}
                disabled={disabled}
              />
            </>
          ),
        },
        {
          value: "catalog",
          label: `Search ${catalogProvider.name}`,
          content: (
            <CatalogSearch
              isPicked={(track) => isOnSetlist(fromCatalog(track))}
              onPick={(track) => onAdd(fromCatalog(track))}
              actionLabel="Add"
              pickedLabel="Added"
              disabled={disabled}
            />
          ),
        },
        {
          value: "manual",
          label: "Add manually",
          content: (
            <ManualSongForm
              withDetails
              genres={genres}
              submitLabel="Add to setlist"
              disabled={disabled}
              onSubmit={(values) => onAdd({ source: "manual", ...values })}
            />
          ),
        },
      ]}
    />
  );
};
