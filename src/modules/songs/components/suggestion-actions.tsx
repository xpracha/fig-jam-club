"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { removeSuggestionAction } from "../actions";

interface SuggestionActionProps {
  songId: number;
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

// DeleteSuggestionButton — lets members delete their own suggestion before its first vote (SONG-1)
export const DeleteSuggestionButton = (props: SuggestionActionProps) => {
  const { isPending, remove } = useRemoveSuggestion(props);
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={isPending}
      aria-label={`Delete ${props.title}`}
      onClick={remove}
    >
      Delete
    </Button>
  );
};

interface SuggestionMenuProps extends SuggestionActionProps {
  /** False for songs on a setlist: take them off the setlist first. */
  removable: boolean;
}

// SuggestionMenu — manager actions on a suggestion (SONG-9)
export const SuggestionMenu = ({
  removable,
  ...props
}: SuggestionMenuProps) => {
  const { isPending, remove } = useRemoveSuggestion(props);
  return (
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
          onClick={remove}
        >
          Remove suggestion
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
