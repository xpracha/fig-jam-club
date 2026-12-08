"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { SLOT_ACTIONS } from "@/components/slot/slot-state";
import type { SlotState } from "@/components/slot/slot-state";

import { changeSlotAction } from "../actions";
import { useSlotSignUp } from "../components/slot-sign-up-provider";
import { getSetlistSlotState } from "../lib/slots";
import type { SlotChange } from "../schemas";
import type { SetlistSlot } from "../types";

const CHANGES: Record<SlotState, SlotChange> = {
  open: "signUp",
  full: "joinQueue",
  mine: "signOut",
  queued: "leaveQueue",
};

/** The slot a button acts on, with the song title for the confirmation. */
export interface SlotTarget {
  itemId: string;
  songTitle: string;
  slot: SetlistSlot;
}

// useSlotSignUpChange — the viewer's action on one slot, with its confirmation and pending state
export const useSlotSignUpChange = ({
  itemId,
  songTitle,
  slot,
}: SlotTarget) => {
  const { sessionId, access } = useSlotSignUp();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const state = getSetlistSlotState(slot);
  const kind = CHANGES[state];

  const run = () =>
    startTransition(async () => {
      try {
        const result = await changeSlotAction({
          kind,
          sessionId,
          itemId,
          instrument: slot.instrument,
        });
        if (!result.ok) {
          toast.error(result.error);
        }
      } catch {
        // An unexpected failure (database busy or down, network): a toast,
        // not the error page, so the viewer can try again.
        toast.error("The change couldn't be saved. Try again.");
      }
    });

  const request = () => {
    if (kind === "signOut" || kind === "leaveQueue") {
      setConfirmOpen(true);
      return;
    }
    run();
  };

  return {
    allowed: access === "allowed",
    kind,
    label: SLOT_ACTIONS[state].label,
    variant: SLOT_ACTIONS[state].variant,
    pending,
    request,
    confirm: {
      open: confirmOpen,
      onOpenChange: setConfirmOpen,
      onConfirm: run,
      kind,
      songTitle,
      slot,
    },
  };
};
