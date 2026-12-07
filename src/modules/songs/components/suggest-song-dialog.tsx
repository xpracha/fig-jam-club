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
import type { SuggestSongInput } from "../schemas";
import { CatalogSearch, ManualSongForm } from "./song-picker";

interface SuggestSongDialogProps {
  /** Ids of the music catalog tracks already in the catalogue: marked instead of offered (SONG-3). */
  catalogTrackIds: string[];
  /** Known genres, offered in the manual form. */
  genres: string[];
}

// SuggestSongDialog — "Suggest a song" button with a music catalog search and a
// manual form (SONG-1 … SONG-3). The suggestion starts with the author's upvote.
export const SuggestSongDialog = ({
  catalogTrackIds,
  genres,
}: SuggestSongDialogProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const inCatalogue = new Set(catalogTrackIds);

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
              isPicked={(track) => inCatalogue.has(track.externalId)}
              onPick={(track) =>
                startTransition(async () => {
                  await suggest(
                    { source: "catalog", externalId: track.externalId },
                    track.title
                  );
                })
              }
              actionLabel="Suggest"
              pickedLabel="In agenda"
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
