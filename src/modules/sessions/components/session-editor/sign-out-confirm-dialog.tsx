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

interface SignOutConfirmDialogProps {
  /** Who the save signs out ("2 players and 1 listener"); null keeps it closed. */
  signOuts: string | null;
  onConfirm: () => void;
  onDismiss: () => void;
}

/** Asks before a save that signs people out of a published session (JAM-8, LIST-2). */
export const SignOutConfirmDialog = ({
  signOuts,
  onConfirm,
  onDismiss,
}: SignOutConfirmDialogProps) => (
  <AlertDialog
    open={signOuts !== null}
    onOpenChange={(open) => {
      if (!open) {
        onDismiss();
      }
    }}
  >
    <AlertDialogContent>
      <AlertDialogTitle>Sign people out?</AlertDialogTitle>
      <AlertDialogDescription>
        Saving will sign out {signOuts}: their songs, slots or places are
        removed or lowered. Players are notified by email.
      </AlertDialogDescription>
      <AlertDialogFooter>
        <AlertDialogClose render={<Button type="button" variant="outline" />}>
          Keep editing
        </AlertDialogClose>
        <AlertDialogClose
          render={<Button type="button" variant="destructive" />}
          onClick={onConfirm}
        >
          Save and sign out
        </AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
