"use client";

import { SlotChip } from "@/components/slot/slot-chip";

import { useSlotSignUpChange } from "../hooks/use-slot-sign-up-change";
import type { SetlistSlot } from "../types";
import { SlotLeaveDialog } from "./slot-leave-dialog";

interface SetlistSlotChipProps {
  itemId: number;
  songTitle: string;
  slot: SetlistSlot;
}

// SetlistSlotChip — a setlist slot whose button saves through a server action
export const SetlistSlotChip = ({
  itemId,
  songTitle,
  slot,
}: SetlistSlotChipProps) => {
  const { allowed, pending, request, confirm } = useSlotSignUpChange({
    itemId,
    songTitle,
    slot,
  });

  return (
    <>
      <SlotChip
        instrument={slot.instrument}
        capacity={slot.capacity}
        players={slot.players}
        queue={slot.queue}
        onAction={allowed ? request : undefined}
        actionPending={pending}
      />
      <SlotLeaveDialog {...confirm} />
    </>
  );
};
