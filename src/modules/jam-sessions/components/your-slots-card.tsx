import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { countSlots, filterSlotsByState } from "../lib/slots";
import type { SetlistItem } from "../types";

interface YourSlotsCardProps {
  setlist: SetlistItem[];
  currentUserId: string;
}

// YourSlotsCard — the current user's sign-ups and the session's free slot count
export const YourSlotsCard = ({
  setlist,
  currentUserId,
}: YourSlotsCardProps) => {
  const mine = filterSlotsByState(setlist, "mine", currentUserId);
  const free = countSlots(filterSlotsByState(setlist, "none", currentUserId));

  return (
    <Card size="sm" variant="highlight" className="w-full sm:w-64">
      <CardHeader>
        <CardTitle>Your slots</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          {mine.length > 0 ? (
            <ul className="font-medium">
              {mine.flatMap(({ song, slots }) =>
                slots.map((slot) => (
                  <li key={`${slot.setlistItemId}-${slot.instrument.id}`}>
                    {slot.instrument.name} · {song.title}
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
            {free} of {countSlots(setlist)} slots still free
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
