"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import type { SlotChange } from "../schemas";
import type { SetlistSlot } from "../types";

interface SlotLeaveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  kind: SlotChange;
  songTitle: string;
  slot: SetlistSlot;
}

// describeLeave — confirmation text for giving up a place or a queue spot
const describeLeave = (
  kind: SlotChange,
  songTitle: string,
  slot: SetlistSlot
): string => {
  if (kind === "leaveQueue") {
    const position = slot.queue.findIndex((p) => p.isViewer) + 1;
    return `You will leave the ${slot.instrument} substitute queue for ${songTitle} and lose your position #${position}.`;
  }
  return `You will be signed out of ${songTitle} (${slot.instrument}). Someone else may take the slot.`;
};

// SlotLeaveDialog — confirmation before signing out of a slot or leaving its queue
export const SlotLeaveDialog = ({
  open,
  onOpenChange,
  onConfirm,
  kind,
  songTitle,
  slot,
}: SlotLeaveDialogProps) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent>
      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
      <AlertDialogDescription>
        {describeLeave(kind, songTitle, slot)}
      </AlertDialogDescription>
      <AlertDialogFooter>
        <AlertDialogClose render={<Button variant="outline" />}>
          Cancel
        </AlertDialogClose>
        <AlertDialogClose
          render={<Button variant="destructive" />}
          onClick={onConfirm}
        >
          {kind === "leaveQueue" ? "Leave queue" : "Sign out"}
        </AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
