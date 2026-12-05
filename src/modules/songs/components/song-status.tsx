import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { sessionHref } from "@/modules/sessions/routes";

import type { SongSuggestion } from "../types";

// SongStatus — "On setlist · <session> →" (SONG-6), "Not on Deezer" or a dash
export const SongStatus = ({
  song,
}: {
  song: Pick<SongSuggestion, "onSetlist" | "fromCatalog">;
}) => {
  if (song.onSetlist) {
    return (
      <Badge
        raised
        className="max-w-full"
        render={<Link href={sessionHref(song.onSetlist.id)} />}
      >
        <span className="truncate">On setlist · {song.onSetlist.title}</span>
        <ArrowRightIcon aria-hidden />
      </Badge>
    );
  }
  if (!song.fromCatalog) {
    return (
      <Badge variant="neutral" raised>
        Not on Deezer
      </Badge>
    );
  }
  return (
    <span className="text-muted-foreground">
      <span aria-hidden>—</span>
      <span className="sr-only">Suggested</span>
    </span>
  );
};
