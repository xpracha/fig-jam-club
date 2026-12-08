"use client";

import { cva } from "class-variance-authority";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import { useId, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import {
  formatShortName,
  formatSlotStatus,
  getSlotState,
  getViewerStatus,
  SLOT_ACTIONS,
} from "./slot-state";
import type { SlotPerson } from "./slot-state";

const NO_PEOPLE: SlotPerson[] = [];

const slotChipVariants = cva(
  "rounded-control edge flex h-full min-w-0 flex-col text-sm",
  {
    variants: {
      state: {
        open: "border-border bg-card border-dashed",
        full: "bg-muted border-transparent",
        mine: "border-primary bg-primary-soft",
        queued: "border-border bg-cta-soft border-dashed",
      },
    },
  }
);

interface SlotChipProps {
  instrument: string;
  /** Places in the slot, shown as "x/y"; more than one expands to the list of players. */
  capacity?: number;
  /** Signed-up players; mark the viewer with `isViewer`. */
  players?: SlotPerson[];
  /** Substitute queue in order; mark the viewer with `isViewer`. */
  queue?: SlotPerson[];
  /** Fired by the state's button: sign up, join queue, sign out or leave queue. */
  onAction?: () => void;
  /**
   * "pending": the action runs (disabled, with a spinner); "disabled": not
   * available, e.g. the viewer is on another instrument of the song.
   */
  actionState?: "ready" | "pending" | "disabled";
  className?: string;
}

// PlayerName — a player's short name with a dot, highlighted for the viewer
const PlayerName = ({ person }: { person: SlotPerson }) => (
  <span className="flex min-w-0 items-center gap-2">
    <span
      aria-hidden
      className={cn(
        "edge border-border size-4 shrink-0 rounded-full",
        person.isViewer ? "bg-primary" : "bg-cta"
      )}
    />
    <span
      title={[person.name, person.surname].filter(Boolean).join(" ")}
      className={cn(
        "truncate font-semibold",
        person.isViewer && "text-primary"
      )}
    >
      {formatShortName(person)}
      {person.isViewer ? <span className="sr-only"> (you)</span> : null}
    </span>
  </span>
);

// SinglePlace — the player of a one-place slot, or "Free"
const SinglePlace = ({ player }: { player?: SlotPerson }) =>
  player ? (
    <PlayerName person={player} />
  ) : (
    <span className="text-muted-foreground shrink-0">Free</span>
  );

/** Compact slot used inside lists (e.g. a setlist song's lineup). */
export const SlotChip = ({
  instrument,
  capacity = 1,
  players = NO_PEOPLE,
  queue = NO_PEOPLE,
  onAction,
  actionState = "ready",
  className,
}: SlotChipProps) => {
  const [expanded, setExpanded] = useState(false);
  const placesId = useId();
  const state = getSlotState({
    filled: players.length,
    capacity,
    viewerStatus: getViewerStatus(players, queue),
  });
  const viewerQueuePosition = queue.findIndex((p) => p.isViewer) + 1;
  const action = onAction ? SLOT_ACTIONS[state] : undefined;
  const [player] = players;
  const freePlaces = Math.max(0, capacity - players.length);
  const count = `${players.length}/${capacity}`;

  return (
    <div
      data-state={state}
      className={cn(slotChipVariants({ state }), className)}
    >
      {/* The instrument and the count always show; names go below, so a long
        one never hides the instrument. */}
      <div className="flex h-10 min-w-0 items-center justify-between gap-2 px-3">
        <span className="font-heading truncate font-bold" title={instrument}>
          {instrument}
        </span>

        {capacity > 1 ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={placesId}
            aria-label={`${count} signed up`}
            onClick={() => setExpanded((open) => !open)}
            className="focus-ring flex shrink-0 items-center gap-1 self-stretch rounded-sm font-semibold tabular-nums hover:underline"
          >
            {count}
            <ChevronDownIcon
              aria-hidden
              className={cn(
                "size-4 transition-transform",
                expanded && "rotate-180"
              )}
            />
          </button>
        ) : (
          <span className="shrink-0 font-semibold tabular-nums">
            {count}
            <span className="sr-only"> signed up</span>
          </span>
        )}
      </div>

      {capacity > 1 ? null : (
        <div className="flex min-w-0 px-3 pb-2">
          <SinglePlace player={player} />
        </div>
      )}

      {capacity > 1 && expanded ? (
        <ul
          id={placesId}
          aria-label={`${instrument} places`}
          className="flex flex-col gap-1.5 px-3 pb-2"
        >
          {players.map((person) => (
            <li key={person.id}>
              <PlayerName person={person} />
            </li>
          ))}
          {Array.from({ length: freePlaces }, (_, index) => (
            <li key={`free-${index}`} className="text-muted-foreground">
              Free
            </li>
          ))}
        </ul>
      ) : null}

      <div
        className={cn(
          "flex flex-1 flex-col gap-2 border-t border-dashed px-3 py-2",
          state === "mine" ? "border-primary/40" : "border-border/60"
        )}
      >
        <div className="flex h-6 min-w-0 items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground truncate">
            {formatSlotStatus({
              filled: players.length,
              capacity,
              queueLength: queue.length,
              viewerQueuePosition,
            })}
          </span>
          {viewerQueuePosition > 0 ? (
            <Badge variant="highlight" raised>
              You · #{viewerQueuePosition}
            </Badge>
          ) : null}
        </div>

        {action ? (
          <Button
            variant={action.variant}
            size="sm"
            disabled={actionState !== "ready"}
            onClick={onAction}
            aria-label={`${action.label}: ${instrument}`}
            className="mt-auto"
          >
            {actionState === "pending" ? (
              <Spinner aria-hidden data-icon="inline-start" />
            ) : null}
            {action.label}
          </Button>
        ) : null}
      </div>
    </div>
  );
};
