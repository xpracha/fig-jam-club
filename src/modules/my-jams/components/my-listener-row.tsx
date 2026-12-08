import { HeadphonesIcon } from "lucide-react";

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

import type { MyListenerPlace } from "../types";

interface MyListenerRowProps {
  listener: MyListenerPlace;
  /** Session title, named on the button for screen readers. */
  sessionTitle: string;
  /** Sign-ups are closed. */
  disabled?: boolean;
  /** Give up the listener place, or leave the waitlist. */
  onLeave: () => void;
}

// MyListenerRow — the member's listener place at a session (LIST-1 … LIST-3),
// with the same wording as the session page's listener card
export const MyListenerRow = ({
  listener,
  sessionTitle,
  disabled = false,
  onLeave,
}: MyListenerRowProps) => {
  const waiting = listener.status === "waitlisted";
  const action = waiting ? "Leave waitlist" : "Not coming";

  return (
    <li className="rounded-control bg-muted flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
      <HeadphonesIcon
        className="text-muted-foreground size-5 shrink-0"
        aria-hidden
      />
      <span className="type-heading-sm min-w-32 flex-1">
        {waiting
          ? `You're #${listener.position} on the listener waitlist`
          : "You're coming as a listener"}
      </span>
      <div className="ml-auto flex items-center gap-2">
        <Badge variant={waiting ? "cta" : "default"} raised>
          {waiting ? `Waitlist #${listener.position}` : "Listener"}
        </Badge>
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button
                variant={waiting ? "outline" : "destructive"}
                size="sm"
                disabled={disabled}
                aria-label={`${action}: ${sessionTitle}`}
              />
            }
          >
            {action}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {waiting
                ? `You will leave the listener waitlist and lose your position #${listener.position}.`
                : "You will give up your listener place. Someone else may take it."}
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
