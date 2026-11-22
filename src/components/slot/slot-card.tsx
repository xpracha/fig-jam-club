import { cva } from "class-variance-authority";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NumberStepper } from "@/components/ui/number-stepper";

import {
  formatSlotCapacity,
  getSlotState,
  getViewerStatus,
} from "./slot-state";
import type { SlotPerson, SlotState } from "./slot-state";

const NO_PEOPLE: SlotPerson[] = [];

const SLOT_ACTIONS: Record<
  SlotState,
  { label: string; variant: "cta" | "outline" | "destructive" }
> = {
  open: { label: "Sign up", variant: "cta" },
  full: { label: "Join queue", variant: "outline" },
  mine: { label: "Sign out", variant: "destructive" },
  queued: { label: "Leave queue", variant: "outline" },
};

const slotCardVariants = cva(
  "rounded-card edge flex min-w-0 flex-col gap-3 p-4",
  {
    variants: {
      look: {
        open: "border-border bg-card border-dashed",
        full: "border-border bg-muted",
        mine: "border-primary bg-primary-soft shadow-elevation-sm",
        queued: "border-border bg-cta-soft border-dashed",
        manage: "border-border bg-card",
      },
    },
  }
);

interface SlotCardProps {
  instrument: string;
  capacity: number;
  /** Signed-up players; mark the logged-in viewer with `isViewer`. */
  players: SlotPerson[];
  /** Substitute queue in order; mark the logged-in viewer with `isViewer`. */
  queue?: SlotPerson[];
  /** Manager view: capacity stepper + remove instead of sign-up actions. */
  manageable?: boolean;
  /** Manager view: fired with the new capacity when the stepper changes. */
  onCapacityChange?: (capacity: number) => void;
  /** Fired by the state's main button (sign up / join queue / sign out / leave queue / remove). */
  onAction?: () => void;
  className?: string;
}

/** One song × instrument slot on the session page (SIGN-1…4, JAM-3). */
export const SlotCard = ({
  instrument,
  capacity,
  players,
  queue = NO_PEOPLE,
  manageable = false,
  onCapacityChange,
  onAction,
  className,
}: SlotCardProps) => {
  const state = getSlotState({
    filled: players.length,
    capacity,
    viewerStatus: getViewerStatus(players, queue),
  });
  // 1-based; 0 means the viewer is not in the queue.
  const viewerQueuePosition = queue.findIndex((p) => p.isViewer) + 1;

  return (
    <article
      data-state={state}
      className={cn(
        slotCardVariants({ look: manageable ? "manage" : state }),
        className
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h4 className="type-heading-sm truncate">{instrument}</h4>
          <span className="text-muted-foreground shrink-0 font-mono text-xs">
            {formatSlotCapacity(players.length, capacity)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {manageable ? (
            <>
              <NumberStepper
                label={`${instrument} capacity`}
                defaultValue={capacity}
                // Never below the people already signed up, never 0
                // (an unwanted slot is removed, not set to 0).
                min={Math.max(1, players.length)}
                onValueChange={onCapacityChange}
              />
              <Button variant="ghost" size="sm" onClick={onAction}>
                Remove
              </Button>
            </>
          ) : (
            <Button
              variant={SLOT_ACTIONS[state].variant}
              size="sm"
              onClick={onAction}
            >
              {SLOT_ACTIONS[state].label}
            </Button>
          )}
        </div>
      </header>

      <ul className="type-body-sm flex flex-wrap gap-x-3 gap-y-1">
        {players.length === 0 ? (
          <li className="text-muted-foreground">Nobody yet</li>
        ) : (
          players.map((p) => (
            <li
              key={p.id}
              className={cn(p.isViewer && "text-primary font-bold")}
            >
              {p.name}
            </li>
          ))
        )}
      </ul>

      {queue.length > 0 ? (
        <footer className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="neutral">Queue {queue.length}</Badge>
          {viewerQueuePosition > 0 ? (
            <Badge variant="highlight" raised>
              You · #{viewerQueuePosition}
            </Badge>
          ) : null}
          <span className="truncate">
            {queue.map((p) => p.name).join(", ")}
          </span>
        </footer>
      ) : null}
    </article>
  );
};
