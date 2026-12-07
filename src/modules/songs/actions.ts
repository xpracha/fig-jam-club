"use server";

// Server actions for the songs module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { SessionChangeError } from "@/modules/sessions/server";
import { canVote } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

import { catalogProvider } from "./catalog/provider";
import { songsHref } from "./routes";
import type { SongsRoute } from "./routes";
import { parseAgendaParams, songIdSchema, suggestSongSchema } from "./schemas";
import {
  addSuggestion,
  getSuggestion,
  removeSong,
  toggleSongVote,
} from "./server";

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

// removeSuggestionAction — delete your own suggestion until someone else
// upvotes it, any off a setlist as a manager, any unplayed as an admin
// (SONG-1, SONG-9)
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

  try {
    await removeSong(suggestion.id);
  } catch (error) {
    // A rule of the sessions module (a played song) is told as it is; anything
    // else is logged, and the user gets a message instead of a crash.
    if (error instanceof SessionChangeError) {
      return { ok: false, error: error.message };
    }
    console.error("Removing a song failed", error);
    return { ok: false, error: "The song couldn't be deleted. Try again." };
  }
  revalidatePath("/songs");
  return { ok: true };
};

export type SuggestSongResult =
  | ActionResult
  /** The song is already in the agenda: where to find it (SONG-3). */
  | { ok: false; error: string; existingHref: SongsRoute };

// suggestSongAction — suggest a music catalog track or a manual song; it starts with
// the author's upvote (SONG-1 … SONG-3)
export const suggestSongAction = async (
  input: unknown
): Promise<SuggestSongResult> => {
  const parsed = suggestSongSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  const user = await getCurrentUser();
  if (!(user && canVote(user.role))) {
    return { ok: false, error: "Only approved members can suggest songs" };
  }

  const result = await addSuggestion(parsed.data, user);
  if (!result.ok) {
    if (result.reason === "notFound") {
      return {
        ok: false,
        error: `This song wasn't found on ${catalogProvider.name}`,
      };
    }
    if (result.reason === "unavailable") {
      return {
        ok: false,
        error: `${catalogProvider.name} isn't answering. Try again later, or add the song manually.`,
      };
    }
    const { existing, tab } = result;
    return {
      ok: false,
      error: `“${existing.title}” is already in the song agenda`,
      existingHref: songsHref(parseAgendaParams({ tab, q: existing.title })),
    };
  }

  revalidatePath("/songs");
  return { ok: true };
};
