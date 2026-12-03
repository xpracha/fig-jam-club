import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { countPlaces, filterSlots, isViewerSlot } from "../lib/slots";
import type { SetlistItem } from "../types";

interface YourSlotsCardProps {
  setlist: SetlistItem[];
}

// YourSlotsCard — the viewer's sign-ups and the session's free place count
export const YourSlotsCard = ({ setlist }: YourSlotsCardProps) => {
  const mine = filterSlots(setlist, isViewerSlot);
  const { total, free } = countPlaces(setlist);

  return (
    <Card size="sm" className="w-full sm:w-64">
      <CardHeader>
        <CardTitle>Your slots</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          {mine.length > 0 ? (
            <ul className="font-medium">
              {mine.flatMap(({ id, song, slots }) =>
                slots.map((slot) => (
                  <li key={`${id}-${slot.instrument}`}>
                    {slot.instrument} · {song.title}
                  </li>
                ))
              )}
            </ul>
          ) : (
            <p className="text-muted-foreground">
              You haven&apos;t signed up for a slot yet.
            </p>
          )}
          <p className="text-muted-foreground text-xs">
            {free} of {total} slots still free
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
