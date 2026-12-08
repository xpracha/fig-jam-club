"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { VoteButton } from "@/components/vote-button";

import { toggleVoteAction } from "../actions";

interface SongVoteButtonProps {
  songId: string;
  title: string;
  votes: number;
  voted: boolean;
  /** Without a role (signed out) the votes show, but voting is off (SONG-4). */
  disabled?: boolean;
}

interface VoteState {
  votes: number;
  voted: boolean;
}

const toggle = ({ votes, voted }: VoteState): VoteState => ({
  votes: voted ? votes - 1 : votes + 1,
  voted: !voted,
});

// SongVoteButton — upvote toggle that updates at once and saves in the background
export const SongVoteButton = ({
  songId,
  title,
  votes,
  voted,
  disabled = false,
}: SongVoteButtonProps) => {
  const [state, toggleOptimistic] = useOptimistic({ votes, voted }, toggle);
  const [, startTransition] = useTransition();

  const vote = () =>
    startTransition(async () => {
      toggleOptimistic(undefined);
      const result = await toggleVoteAction({ songId });
      if (!result.ok) {
        toast.error(result.error);
      }
    });

  return (
    <VoteButton
      count={state.votes}
      voted={state.voted}
      disabled={disabled}
      title={disabled ? "Only approved members can vote" : undefined}
      aria-label={`Upvote ${title} (${state.votes} votes)`}
      onClick={vote}
    />
  );
};
