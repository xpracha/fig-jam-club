import { cva } from "class-variance-authority";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";

import { getSlotState, getViewerStatus } from "./slot-state";
import type { SlotPerson } from "./slot-state";

const NO_PEOPLE: SlotPerson[] = [];

const slotChipVariants = cva(
  "rounded-control edge flex h-10 min-w-0 items-center justify-between gap-3 px-3 text-sm",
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
  /** The player in a single-capacity slot; mark the viewer with `isViewer`. */
  player?: SlotPerson;
  /** Substitute queue in order; mark the viewer with `isViewer`. */
  queue?: SlotPerson[];
  onSignUp?: () => void;
  className?: string;
}

/** Compact slot used inside lists (e.g. a setlist song's lineup). */
export const SlotChip = ({
  instrument,
  player,
  queue = NO_PEOPLE,
  onSignUp,
  className,
}: SlotChipProps) => {
  const state = getSlotState({
    filled: player ? 1 : 0,
    capacity: 1,
    viewerStatus: getViewerStatus(player ? [player] : NO_PEOPLE, queue),
  });
  const queueLength = queue.length;
  // 1-based; 0 means the viewer is not in the queue.
  const viewerQueuePosition = queue.findIndex((p) => p.isViewer) + 1;
  const showViewerPosition = viewerQueuePosition > 0;

  return (
    <div
      data-state={state}
      className={cn(slotChipVariants({ state }), className)}
    >
      <span className="font-heading truncate font-bold">{instrument}</span>

      {player ? (
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden
            className={cn(
              "edge border-border size-4 shrink-0 rounded-full",
              state === "mine" ? "bg-primary" : "bg-cta"
            )}
          />
          <span
            className={cn(
              "truncate font-semibold",
              state === "mine" && "text-primary"
            )}
          >
            {player.name}
          </span>
          {showViewerPosition ? (
            <Badge variant="highlight" raised>
              You · #{viewerQueuePosition}
            </Badge>
          ) : null}
          {!showViewerPosition && queueLength > 0 ? (
            <Badge variant="cta">Queue {queueLength}</Badge>
          ) : null}
        </span>
      ) : (
        <button
          type="button"
          onClick={onSignUp}
          className="font-heading text-primary focus-visible:ring-ring/50 shrink-0 rounded-sm font-bold hover:underline focus-visible:ring-3 focus-visible:outline-none"
        >
          + Sign up
        </button>
      )}
    </div>
  );
};
