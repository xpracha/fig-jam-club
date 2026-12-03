import { SlotChip } from "@/components/slot/slot-chip";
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

import { countPlaces } from "../lib/slots";
import type { SetlistItem } from "../types";

interface SongCardProps {
  item: SetlistItem;
}

// SongCard — one setlist song with its instrument slots
export const SongCard = ({ item }: SongCardProps) => {
  const { free } = countPlaces([item]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <span className="text-muted-foreground w-6 text-lg tabular-nums">
            {String(item.position).padStart(2, "0")}
          </span>

          <SongCover songId={item.song.id} className="size-10 rounded-md" />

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

      <CardContent>
        <ul className="flex flex-col gap-2 sm:grid sm:grid-cols-3 xl:grid-cols-5">
          {item.slots.map((slot) => (
            <li key={slot.instrument}>
              <SlotChip
                instrument={slot.instrument}
                player={slot.players[0]}
                queue={slot.queue}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
