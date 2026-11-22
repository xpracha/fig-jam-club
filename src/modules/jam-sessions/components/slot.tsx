import { PlusIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { getSlotState } from "../lib/slots";
import type { Slot as SlotData } from "../types";

const shortName = (name: string) => {
  const [first, ...rest] = name.split(" ");
  const last = rest.at(-1);
  return last ? `${first} ${last[0]}.` : first;
};

interface SlotProps {
  slot: SlotData;
  currentUserId: string | null;
}

// Slot — one instrument slot of a song, free, mine or taken by someone else
export const Slot = ({ slot, currentUserId }: SlotProps) => {
  const state = getSlotState(slot, currentUserId);

  return (
    <div
      className={cn(
        "flex h-10 items-center justify-between gap-2 rounded-lg px-3 text-sm",
        state === "none" && "border-border border border-dashed",
        state === "mine" &&
          "bg-highlight ring-highlight-foreground text-highlight-foreground ring-1",
        state === "other" && "bg-muted"
      )}
    >
      <span className="text-foreground truncate font-medium">
        {slot.instrument.name}
      </span>

      {slot.performer === null ? (
        <Button variant="highlight" size="xs" className="hover:cursor-pointer">
          <PlusIcon data-icon="inline-start" aria-hidden />
          Sign up
        </Button>
      ) : (
        <span className="flex min-w-0 items-center gap-1.5">
          <Avatar
            size="sm"
            variant={state === "mine" ? "highlight" : "amber"}
            aria-hidden
          >
            <AvatarFallback />
          </Avatar>

          <span className="truncate">
            {state === "mine" ? "You" : shortName(slot.performer.name)}
          </span>
        </span>
      )}
    </div>
  );
};
