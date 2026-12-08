import { SongCover } from "@/components/song-cover";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { countPlaces, isViewerSpot } from "../lib/slots";
import type { SetlistItem } from "../types";
import { SetlistSlotChip } from "./setlist-slot-chip";

interface SongCardProps {
  item: SetlistItem;
}

// SongCard — one setlist song with its instrument slots
export const SongCard = ({ item }: SongCardProps) => {
  const { free } = countPlaces([item]);
  const viewerOnSong = item.slots.some(isViewerSpot);

  return (
    <Card className="max-sm:overflow-visible">
      <div className="max-sm:bg-card max-sm:border-border/60 max-sm:sticky max-sm:top-0 max-sm:z-10 max-sm:-mt-2 max-sm:border-b max-sm:py-2">
        <CardHeader>
          <div className="flex items-center gap-4">
            <span className="text-muted-foreground w-6 text-lg tabular-nums">
              {String(item.position).padStart(2, "0")}
            </span>

            <SongCover
              songId={item.song.id}
              coverUrl={item.song.coverUrl}
              className="size-10 rounded-md"
            />

            <div>
              <CardTitle>{item.song.title}</CardTitle>
              <CardDescription>{item.song.artist}</CardDescription>
            </div>
          </div>

          <CardAction>
            {free === 0 ? (
              <Badge variant="success">Full</Badge>
            ) : (
              <Badge variant="cta">{free} free</Badge>
            )}
          </CardAction>
        </CardHeader>
      </div>

      <CardContent>
        <ul className="flex flex-col gap-2 sm:grid sm:grid-cols-3 xl:grid-cols-5">
          {item.slots.map((slot) => (
            <li key={slot.instrument}>
              <SetlistSlotChip
                itemId={item.id}
                songTitle={item.song.title}
                slot={slot}
                viewerOnOtherInstrument={viewerOnSong && !isViewerSpot(slot)}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
