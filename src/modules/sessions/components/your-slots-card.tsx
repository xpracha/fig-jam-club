"use client";

import { ListXIcon, LogOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { useSlotSignUpChange } from "../hooks/use-slot-sign-up-change";
import type { SlotTarget } from "../hooks/use-slot-sign-up-change";
import { countPlaces, filterSlots, getSetlistSlotState } from "../lib/slots";
import type { SetlistItem, SetlistSlot } from "../types";
import { SlotLeaveDialog } from "./slot-leave-dialog";

interface YourSlotsCardProps {
  setlist: SetlistItem[];
}

// isViewerSpot — whether the viewer plays or waits in a slot
const isViewerSpot = (slot: SetlistSlot): boolean => {
  const state = getSetlistSlotState(slot);
  return state === "mine" || state === "queued";
};

// formatSpot — "Drums · Wonderwall" or "Drums · Wonderwall · queue #2"
const formatSpot = (slot: SetlistSlot, songTitle: string): string => {
  const position = slot.queue.findIndex((p) => p.isViewer) + 1;
  const base = `${slot.instrument} · ${songTitle}`;
  return position > 0 ? `${base} · queue #${position}` : base;
};

// YourSlotLine — one slot or queue spot of the viewer with its action
const YourSlotLine = (target: SlotTarget) => {
  const { allowed, kind, label, variant, pending, request, confirm } =
    useSlotSignUpChange(target);
  const { songTitle, slot } = target;
  const spot = formatSpot(slot, songTitle);
  const Icon = kind === "leaveQueue" ? ListXIcon : LogOutIcon;

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <span title={spot} className="line-clamp-2 text-sm wrap-break-word">
        {spot}
      </span>
      {allowed ? (
        <Button
          variant={variant}
          size="icon-sm"
          disabled={pending}
          onClick={request}
          title={label}
          aria-label={`${label}: ${songTitle} (${slot.instrument})`}
        >
          <Icon aria-hidden />
        </Button>
      ) : null}
      <SlotLeaveDialog {...confirm} />
    </li>
  );
};

// YourSlotsCard — the viewer's sign-ups and queue spots, and the session's free place count
export const YourSlotsCard = ({ setlist }: YourSlotsCardProps) => {
  const spots = filterSlots(setlist, isViewerSpot);
  const { total, free } = countPlaces(setlist);

  return (
    <Card size="sm" className="w-full sm:w-72">
      <CardHeader>
        <CardTitle>Your slots</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          {spots.length > 0 ? (
            <ul className="flex flex-col gap-2 font-medium">
              {spots.flatMap(({ id, song, slots }) =>
                slots.map((slot) => (
                  <YourSlotLine
                    key={`${id}-${slot.instrument}`}
                    itemId={id}
                    songTitle={song.title}
                    slot={slot}
                  />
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
