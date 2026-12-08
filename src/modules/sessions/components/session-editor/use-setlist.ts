"use client";

import { useFieldArray } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { isOnSetlist as isSongOnSetlist, withSlots } from "../../lib/setlist";
import { toSetlistSong } from "../../schemas";
import type {
  SessionFormInput,
  SetlistSlotInput,
  SetlistSongPick,
} from "../../schemas";

/** The setlist of the session form: add, move and remove songs, add slots to all. */
export const useSetlist = (form: UseFormReturn<SessionFormInput>) => {
  const setlist = useFieldArray({ control: form.control, name: "setlist" });

  // `fields[].id` is react-hook-form's row key, not the song's.
  const isOnSetlist = (song: SetlistSongPick) =>
    isSongOnSetlist(setlist.fields.map(toSetlistSong), toSetlistSong(song));

  // addSong — appends the song; a duplicate is refused with a toast, and the
  // false keeps the manual form filled so it can be fixed
  const addSong = (song: SetlistSongPick) => {
    if (isOnSetlist(song)) {
      toast.error(`${song.title} is already on the setlist`);
      return false;
    }
    setlist.append({ ...song, slots: [] });
    toast.success(`${song.title} added to the setlist`);
    return true;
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

  return {
    items: setlist.fields,
    isOnSetlist,
    handleAddSong: addSong,
    handleMoveSong: setlist.move,
    handleRemoveSong: removeSong,
    handleAddSlotsToAll: addSlotsToAll,
  };
};
