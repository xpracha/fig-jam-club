import { SongCover } from "@/components/song-cover";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { MySignup } from "../types";

interface MySignupRowProps {
  signup: MySignup;
  /** Sign-ups are closed, or the sign-out is being saved. */
  disabled?: boolean;
  /** Sign out of the slot, or leave the substitute queue. */
  onLeave: () => void;
}

export const MySignupRow = ({
  signup,
  disabled = false,
  onLeave,
}: MySignupRowProps) => {
  const queued = signup.status === "substitute";
  const action = queued ? "Leave queue" : "Sign out";

  return (
    <li className="rounded-control bg-muted flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
      <SongCover coverUrl={signup.coverUrl} size="sm" />

      <div className="flex min-w-32 flex-1 flex-col">
        <span className="type-heading-sm truncate">{signup.songTitle}</span>
        <span className="text-muted-foreground truncate text-xs">
          {signup.artist}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {queued ? (
          <Badge variant="cta" raised>
            {signup.instrument} · Substitute #{signup.queuePosition}
          </Badge>
        ) : (
          <Badge raised>{signup.instrument}</Badge>
        )}
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button
                variant={queued ? "outline" : "destructive"}
                size="sm"
                disabled={disabled}
                aria-label={`${action}: ${signup.songTitle} (${signup.instrument})`}
              />
            }
          >
            {action}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {queued
                ? `You will leave the ${signup.instrument} substitute queue for ${signup.songTitle} and lose your position #${signup.queuePosition}.`
                : `You will be signed out of ${signup.songTitle} (${signup.instrument}). Someone else may take the slot.`}
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="outline" />}>
                Cancel
              </AlertDialogClose>
              <AlertDialogClose
                render={<Button variant="destructive" />}
                onClick={onLeave}
              >
                {action}
              </AlertDialogClose>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
};
