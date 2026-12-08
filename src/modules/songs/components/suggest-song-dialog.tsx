"use client";

import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { suggestSongAction } from "../actions";
import { catalogProvider } from "../catalog/provider";
import { formatPlayedDate } from "../format";
import type { SuggestSongInput } from "../schemas";
import type { SongState } from "../types";
import { CatalogSearch, ManualSongForm } from "./song-picker";
import type { TrackNote } from "./song-picker";

interface SuggestSongDialogProps {
  /**
   * Where the agenda has each music catalog track, by its id: tracks in
   * Suggestions or On setlist are marked instead of offered (SONG-3); played
   * ones can be suggested again.
   */
  trackStates: Record<string, SongState>;
  /** Known genres, offered in the manual form. */
  genres: string[];
}

// SuggestSongDialog — "Suggest a song" button with a music catalog search and a
// manual form (SONG-1 … SONG-3). The suggestion starts with the author's upvote.
export const SuggestSongDialog = ({
  trackStates,
  genres,
}: SuggestSongDialogProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const inAgenda = (externalId: string) => {
    const state = trackStates[externalId];
    return state !== undefined && state.tab !== "played";
  };
  // A played track is offered again, with when it was played (SONG-7).
  const noteFor = (externalId: string): TrackNote | null => {
    const state = trackStates[externalId];
    return state?.tab === "played"
      ? {
          detail: `Played ${formatPlayedDate(state.lastPlayed.startsAt)}`,
          actionLabel: "Suggest again",
        }
      : null;
  };

  /** Saves the suggestion; true when it was added. */
  const suggest = async (input: SuggestSongInput, title: string) => {
    const result = await suggestSongAction(input);
    if (result.ok) {
      toast.success(`Suggested “${title}”`);
      setOpen(false);
      return true;
    }
    if ("existingHref" in result) {
      const { existingHref } = result;
      toast.error(result.error, {
        action: {
          label: "Show it",
          onClick: () => {
            setOpen(false);
            router.push(existingHref);
          },
        },
      });
    } else {
      toast.error(result.error);
    }
    return false;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="cta" className="self-start sm:self-auto" />}
      >
        <PlusIcon aria-hidden />
        Suggest a song
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Suggest a song</DialogTitle>
        <DialogDescription>
          Find it on {catalogProvider.name}, or add it by hand when it isn’t
          there. Your suggestion starts with your upvote.
        </DialogDescription>

        <Tabs defaultValue="catalog">
          <TabsList>
            <TabsTrigger value="catalog">
              Search {catalogProvider.name}
            </TabsTrigger>
            <TabsTrigger value="manual">Add manually</TabsTrigger>
          </TabsList>

          <TabsContent value="catalog">
            <CatalogSearch
              isPicked={(track) => inAgenda(track.externalId)}
              noteFor={(track) => noteFor(track.externalId)}
              onPick={(track) =>
                startTransition(async () => {
                  await suggest(
                    { source: "catalog", externalId: track.externalId },
                    track.title
                  );
                })
              }
              actionLabel="Suggest"
              pickedLabel={(track) =>
                trackStates[track.externalId]?.tab === "on-setlist"
                  ? "On setlist"
                  : "In agenda"
              }
              disabled={isPending}
            />
          </TabsContent>

          <TabsContent value="manual">
            <ManualSongForm
              withDetails
              genres={genres}
              submitLabel="Suggest song"
              onSubmit={(values) =>
                suggest({ source: "manual", ...values }, values.title)
              }
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
