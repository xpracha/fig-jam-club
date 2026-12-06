import { cva } from "class-variance-authority";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  formatQueueStatus,
  formatShortName,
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
  /** The player in a single-capacity slot; mark the viewer with `isViewer`. */
  player?: SlotPerson;
  /** Substitute queue in order; mark the viewer with `isViewer`. */
  queue?: SlotPerson[];
  /** Fired by the state's button: sign up, join queue, sign out or leave queue. */
  onAction?: () => void;
  /** Disables the button while its action runs. */
  actionPending?: boolean;
  className?: string;
}

/** Compact slot used inside lists (e.g. a setlist song's lineup). */
export const SlotChip = ({
  instrument,
  player,
  queue = NO_PEOPLE,
  onAction,
  actionPending = false,
  className,
}: SlotChipProps) => {
  const state = getSlotState({
    filled: player ? 1 : 0,
    capacity: 1,
    viewerStatus: getViewerStatus(player ? [player] : NO_PEOPLE, queue),
  });
  const viewerQueuePosition = queue.findIndex((p) => p.isViewer) + 1;
  const action = onAction ? SLOT_ACTIONS[state] : undefined;
  const status = player
    ? formatQueueStatus(queue.length, viewerQueuePosition)
    : "Nobody signed up yet";

  return (
    <div
      data-state={state}
      className={cn(slotChipVariants({ state }), className)}
    >
      <div className="flex h-10 min-w-0 items-center justify-between gap-3 px-3">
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
              {formatShortName(player)}
            </span>
          </span>
        ) : (
          <span className="text-muted-foreground shrink-0">Free</span>
        )}
      </div>

      <div
        className={cn(
          "flex flex-1 flex-col gap-2 border-t border-dashed px-3 py-2",
          state === "mine" ? "border-primary/40" : "border-border/60"
        )}
      >
        <div className="flex h-6 min-w-0 items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground truncate">{status}</span>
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
            disabled={actionPending}
            onClick={onAction}
            aria-label={`${action.label}: ${instrument}`}
            className="mt-auto"
          >
            {action.label}
          </Button>
        ) : null}
      </div>
    </div>
  );
};
