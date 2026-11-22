import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { countSlots, filterSlotsByState } from "../lib/slots";
import type { SetlistItem } from "../types";
import { Slot } from "./slot";

const songColors = [
  "bg-amber-400",
  "bg-emerald-600",
  "bg-red-500",
  "bg-violet-600",
  "bg-sky-500",
  "bg-pink-500",
];

interface SongCardProps {
  item: SetlistItem;
  currentUserId: string | null;
}

// SongCard — one setlist song with its instrument slots
export const SongCard = ({ item, currentUserId }: SongCardProps) => {
  const free = countSlots(filterSlotsByState([item], "none", currentUserId));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <span className="text-muted-foreground w-6 text-lg tabular-nums">
            {String(item.position).padStart(2, "0")}
          </span>

          <span
            aria-hidden
            className={cn(
              "size-10 shrink-0 rounded-md",
              songColors[item.song.id % songColors.length]
            )}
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
            <Badge variant="warning">{free} free</Badge>
          )}
        </CardAction>
      </CardHeader>

      <CardContent>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {item.slots.map((slot) => (
            <li key={slot.instrument.id}>
              <Slot slot={slot} currentUserId={currentUserId} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
