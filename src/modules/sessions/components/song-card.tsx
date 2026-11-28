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
  "bg-cta",
  "bg-success",
  "bg-punch",
  "bg-primary",
  "bg-chart-5",
  "bg-destructive",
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
              songColors[(item.position - 1) % songColors.length]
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
            <Badge variant="cta">{free} free</Badge>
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
