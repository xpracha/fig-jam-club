"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";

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

import { deleteUserAction } from "../actions";

interface DeleteUserButtonProps {
  userId: string;
  name: string;
}

/**
 * "Delete" in the admin user list (ADM-2), asking first: it can't be undone.
 * The dismiss button has focus, so pressing Enter keeps the account.
 */
export const DeleteUserButton = ({ userId, name }: DeleteUserButtonProps) => {
  const keepRef = useRef<HTMLButtonElement>(null);
  const [isPending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const result = await deleteUserAction({ userId });
      if (result.ok) {
        toast.success(`${name}'s account deleted`);
      } else {
        toast.error(result.error);
      }
    });

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isPending}
            aria-label={`Delete ${name}`}
          />
        }
      >
        Delete
      </AlertDialogTrigger>
      <AlertDialogContent initialFocus={keepRef}>
        <AlertDialogTitle>Delete {name}&apos;s account?</AlertDialogTitle>
        <AlertDialogDescription>
          They are signed out of every slot and listener place, and the next
          substitute or waitlisted listener moves up. Their song suggestions
          stay. This can&apos;t be undone.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose
            ref={keepRef}
            render={<Button type="button" variant="outline" />}
          >
            Keep account
          </AlertDialogClose>
          <AlertDialogClose
            render={<Button type="button" variant="destructive" />}
            onClick={remove}
          >
            Delete account
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
