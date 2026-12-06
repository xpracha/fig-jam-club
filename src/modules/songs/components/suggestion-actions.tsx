"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import type { PointerEvent } from "react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTrigger,
} from "@/components/ui/popover";

import { removeSuggestionAction } from "../actions";
import type { RemovalImpact, RemoveBlock } from "../types";

interface SuggestionActionProps {
  songId: string;
  title: string;
}

// useRemoveSuggestion — removes the suggestion and reports the result in a toast
const useRemoveSuggestion = ({ songId, title }: SuggestionActionProps) => {
  const [isPending, startTransition] = useTransition();
  const remove = () =>
    startTransition(async () => {
      const result = await removeSuggestionAction({ songId });
      if (result.ok) {
        toast.success(`Removed “${title}”`);
      } else {
        toast.error(result.error);
      }
    });
  return { isPending, remove };
};

interface ConfirmRemoveContentProps {
  title: string;
  /** The song is on upcoming setlists: only an admin gets this far. */
  impact?: RemovalImpact | null;
  onConfirm: () => void;
}

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

// impactText — "It is on the setlists of 2 sessions; 5 people …"
const impactText = ({ sessions, people }: RemovalImpact) => {
  const where = `It is on the setlist of ${plural(sessions, "upcoming or draft session", "upcoming or draft sessions")}`;
  if (people === 0) {
    return `${where}, and it will be taken off. Nobody is signed up to play it.`;
  }
  return `${where}. It will be taken off, and ${plural(people, "person", "people")} signed up to play it will be signed out and emailed.`;
};

// ConfirmRemoveContent — asks before deleting, since a deleted suggestion and
// its votes can't be brought back; for an admin it tells what else goes
const ConfirmRemoveContent = ({
  title,
  impact = null,
  onConfirm,
}: ConfirmRemoveContentProps) => (
  <AlertDialogContent>
    <AlertDialogTitle>Delete “{title}”?</AlertDialogTitle>
    <AlertDialogDescription>
      {impact ? `${impactText(impact)} ` : null}
      The song and all its votes will be removed from the agenda. This
      can&apos;t be undone.
    </AlertDialogDescription>
    <AlertDialogFooter>
      <AlertDialogClose render={<Button variant="outline" />}>
        Cancel
      </AlertDialogClose>
      <AlertDialogClose
        render={<Button variant="destructive" />}
        onClick={onConfirm}
      >
        Delete
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
);

const REMOVE_BLOCK_MESSAGES: Record<RemoveBlock, string> = {
  played: "This song was played at a finished session, so it can't be deleted.",
  voted: "You can't delete your suggestion once someone else upvotes it.",
  onSetlist: "This song is on an upcoming setlist, so it can't be deleted.",
};

// How long the "why can't I delete" message stays open on its own.
const BLOCK_MESSAGE_MS = 4000;

interface BlockedDeleteButtonProps {
  title: string;
  block: RemoveBlock;
}

// BlockedDeleteButton — a disabled-looking Delete that explains on click or tap
// why the suggestion can't be deleted. Closes on a second click, a click
// outside, Escape, or by itself after a few seconds; the countdown waits while
// the mouse is over the message and starts over when it leaves.
const BlockedDeleteButton = ({ title, block }: BlockedDeleteButtonProps) => {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!open || hovered) {
      return;
    }
    const timer = setTimeout(() => setOpen(false), BLOCK_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [open, hovered]);

  const changeOpen = (next: boolean) => {
    setOpen(next);
    // Closing with the mouse still on the message (Escape) never fires a
    // pointer leave, so reset it here for the next opening.
    if (!next) {
      setHovered(false);
    }
  };

  // Only a real mouse hovers: a touch fires enter/leave around every tap.
  const onHover = (value: boolean) => (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      setHovered(value);
    }
  };

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            aria-disabled
            aria-label={`Delete ${title}`}
          />
        }
      >
        Delete
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        onPointerEnter={onHover(true)}
        onPointerLeave={onHover(false)}
      >
        <PopoverDescription>{REMOVE_BLOCK_MESSAGES[block]}</PopoverDescription>
      </PopoverContent>
    </Popover>
  );
};

interface DeleteSuggestionButtonProps extends SuggestionActionProps {
  /** Why the author can't delete it right now; null when they can. */
  block: RemoveBlock | null;
  /** What an admin's delete takes with it; null off a setlist. */
  impact?: RemovalImpact | null;
}

// DeleteSuggestionButton — lets members delete their own suggestion (SONG-1),
// or explains why they can't.
export const DeleteSuggestionButton = ({
  block,
  impact = null,
  ...props
}: DeleteSuggestionButtonProps) => {
  const { isPending, remove } = useRemoveSuggestion(props);

  if (block !== null) {
    return <BlockedDeleteButton title={props.title} block={block} />;
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            disabled={isPending}
            aria-label={`Delete ${props.title}`}
          />
        }
      >
        Delete
      </AlertDialogTrigger>
      <ConfirmRemoveContent
        title={props.title}
        impact={impact}
        onConfirm={remove}
      />
    </AlertDialog>
  );
};

interface SuggestionMenuProps extends SuggestionActionProps {
  /** False for played songs, and for songs on a setlist unless the viewer is an admin. */
  removable: boolean;
  /** On upcoming setlists: the confirmation tells what the delete takes with it. */
  impact?: RemovalImpact | null;
}

// SuggestionMenu — manager actions on a suggestion (SONG-9)
export const SuggestionMenu = ({
  removable,
  impact = null,
  ...props
}: SuggestionMenuProps) => {
  const { isPending, remove } = useRemoveSuggestion(props);
  // The dialog lives outside the menu: picking an item closes and unmounts
  // the menu, which would take a dialog inside it along.
  const [confirmOpen, setConfirmOpen] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${props.title}`}
            />
          }
        >
          <EllipsisVerticalIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {/* Not implemented yet: edit form for title, artist and genre. */}
          <DropdownMenuItem disabled>Edit suggestion</DropdownMenuItem>
          {/* Not implemented yet: needs the session it was played at. */}
          <DropdownMenuItem disabled>Mark as played</DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={!removable || isPending}
            onClick={() => setConfirmOpen(true)}
          >
            Remove suggestion
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <ConfirmRemoveContent
          title={props.title}
          impact={impact}
          onConfirm={remove}
        />
      </AlertDialog>
    </>
  );
};
