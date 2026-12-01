"use server";

// Server actions for the songs module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/modules/users/actions";
import { getCurrentUser } from "@/modules/users/server";

import { canVote } from "./lib/agenda";
import { songIdSchema } from "./schemas";
import { getSuggestion, removeSong, toggleSongVote } from "./server";

// toggleVoteAction — upvote a suggestion, or take the vote back (SONG-4)
export const toggleVoteAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = songIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  const user = await getCurrentUser();
  if (!(user && canVote(user.role))) {
    return { ok: false, error: "Only approved members can vote" };
  }
  // Played songs keep their final votes.
  if (!(await getSuggestion(parsed.data.songId, user))) {
    return { ok: false, error: "This song is no longer a suggestion" };
  }

  await toggleSongVote(parsed.data.songId, user.id);
  revalidatePath("/songs");
  return { ok: true };
};

// removeSuggestionAction — delete your own suggestion until someone else upvotes it, or any as a manager (SONG-1, SONG-9)
export const removeSuggestionAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = songIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Unauthorized" };
  }
  const suggestion = await getSuggestion(parsed.data.songId, user);
  if (!suggestion?.removable) {
    return { ok: false, error: "You can't remove this suggestion" };
  }

  await removeSong(suggestion.id);
  revalidatePath("/songs");
  return { ok: true };
};
