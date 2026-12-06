"use client";

import { useRef } from "react";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface CancelSessionButtonProps {
  /** Session title, named in the question. */
  title: string;
  /** A draft is deleted; a published session is cancelled. */
  isDraft: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}

/**
 * "Cancel session" / "Delete draft", asking first (#58): both are one-way.
 * The dismiss button has focus, so pressing Enter keeps the session.
 */
export const CancelSessionButton = ({
  title,
  isDraft,
  disabled,
  onConfirm,
}: CancelSessionButtonProps) => {
  const keepRef = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button type="button" variant="destructive" disabled={disabled} />
        }
      >
        {isDraft ? "Delete draft" : "Cancel session"}
      </AlertDialogTrigger>
      <AlertDialogContent initialFocus={keepRef}>
        <AlertDialogTitle>
          {isDraft ? "Delete this draft?" : `Cancel ${title}?`}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {isDraft
            ? "The draft and its setlist will be deleted. This can't be undone."
            : "Everyone signed up will be signed out and notified by email. This can't be undone."}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose
            ref={keepRef}
            render={<Button type="button" variant="outline" />}
          >
            {isDraft ? "Keep draft" : "Keep session"}
          </AlertDialogClose>
          <AlertDialogClose
            render={<Button type="button" variant="destructive" />}
            onClick={onConfirm}
          >
            {isDraft ? "Delete draft" : "Cancel session"}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
