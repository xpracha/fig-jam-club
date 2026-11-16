import { cva } from "class-variance-authority";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";

import { getSlotState } from "./slot-state";
import type { SlotPerson, ViewerSlotStatus } from "./slot-state";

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
  /** The player in a single-capacity slot (compact view). */
  player?: SlotPerson;
  queueLength?: number;
  /** 1-based position of the viewer in the queue, if queued. */
  viewerQueuePosition?: number;
  viewerStatus?: ViewerSlotStatus;
  onSignUp?: () => void;
  className?: string;
}

/** Compact slot used inside lists (e.g. a setlist song's lineup). */
export const SlotChip = ({
  instrument,
  player,
  queueLength = 0,
  viewerQueuePosition,
  viewerStatus = "none",
  onSignUp,
  className,
}: SlotChipProps) => {
  const state = getSlotState({
    filled: player ? 1 : 0,
    capacity: 1,
    viewerStatus,
  });
  const showViewerPosition =
    state === "queued" && viewerQueuePosition !== undefined;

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
