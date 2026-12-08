"use client";

import { useRouter } from "next/navigation";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { deleteOwnAccountAction } from "../actions";

/**
 * "Delete account" on the profile (AUTH-5), asking first. Afterwards the user
 * is logged out and lands on the home page. The dismiss button has focus, so
 * pressing Enter keeps the account.
 */
export const DeleteAccountCard = () => {
  const router = useRouter();
  const keepRef = useRef<HTMLButtonElement>(null);
  const [isPending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const result = await deleteOwnAccountAction();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Your account was deleted");
      router.push("/");
      router.refresh();
    });

  return (
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>Delete account</CardTitle>
        <CardDescription>
          Signs you out of every session you joined and deletes your profile.
          Your song suggestions stay in the agenda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button
                type="button"
                variant="destructive"
                disabled={isPending}
              />
            }
          >
            Delete account
          </AlertDialogTrigger>
          <AlertDialogContent initialFocus={keepRef}>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              You are signed out of every slot and listener place, and the next
              person in line moves up. This can&apos;t be undone.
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
      </CardContent>
    </Card>
  );
};
