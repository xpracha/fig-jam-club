"use server";

// Server actions for the songs module. Each one is a public endpoint:
// validate the input and check the session before doing anything.

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { canManageSongs, canVote } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

import { catalogProvider } from "./catalog/provider";
import { songsHref } from "./routes";
import type { SongsRoute } from "./routes";
import {
  editSuggestionSchema,
  parseAgendaParams,
  songIdSchema,
  suggestSongSchema,
} from "./schemas";
import {
  addSuggestion,
  editSuggestion,
  getSuggestion,
  removeSuggestion,
  suggestAgain,
  toggleSongVote,
} from "./server";
import type { AddSuggestionResult } from "./server";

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
  // Only suggestions can be voted on: a song on a setlist or played has none.
  if (!(await getSuggestion(parsed.data.songId, user, new Date()))) {
    return { ok: false, error: "This song is no longer a suggestion" };
  }

  await toggleSongVote(parsed.data.songId, user.id);
  revalidatePath("/songs");
  return { ok: true };
};

// removeSuggestionAction — delete your own suggestion until someone else
// upvotes it, or any as a manager or admin (SONG-1, SONG-9)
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
  const suggestion = await getSuggestion(parsed.data.songId, user, new Date());
  if (!suggestion?.removable) {
    return { ok: false, error: "You can't remove this suggestion" };
  }

  try {
    await removeSuggestion(suggestion.id);
  } catch (error) {
    // Logged; the user gets a message instead of a crash.
    console.error("Removing a song failed", error);
    return { ok: false, error: "The song couldn't be deleted. Try again." };
  }
  revalidatePath("/songs");
  return { ok: true };
};

// editSuggestionAction — a manager or admin corrects a suggested song's
// details (SONG-9)
export const editSuggestionAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = editSuggestionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  const user = await getCurrentUser();
  if (!(user && canManageSongs(user.role))) {
    return { ok: false, error: "Only session managers can edit suggestions" };
  }

  const result = await editSuggestion(parsed.data);
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.reason === "notFound"
          ? "This song is no longer a suggestion"
          : `The club already has “${result.existing.title}” by ${result.existing.artist}`,
    };
  }
  revalidatePath("/songs");
  return { ok: true };
};

export type SuggestSongResult =
  | ActionResult
  /** The song is already in the agenda: where to find it (SONG-3). */
  | { ok: false; error: string; existingHref: SongsRoute };

// toSuggestSongResult — what the user is told about a suggestion
const toSuggestSongResult = (
  result: AddSuggestionResult
): SuggestSongResult => {
  if (result.ok) {
    revalidatePath("/songs");
    return { ok: true };
  }
  switch (result.reason) {
    case "notFound": {
      return {
        ok: false,
        error: `This song wasn't found on ${catalogProvider.name}`,
      };
    }
    case "unavailable": {
      return {
        ok: false,
        error: `${catalogProvider.name} isn't answering. Try again later, or add the song manually.`,
      };
    }
    default: {
      const { existing, tab } = result;
      return {
        ok: false,
        error:
          tab === "on-setlist"
            ? `“${existing.title}” is already on an upcoming setlist`
            : `“${existing.title}” is already in the song agenda`,
        existingHref: songsHref(parseAgendaParams({ tab, q: existing.title })),
      };
    }
  }
};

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
  return toSuggestSongResult(
    await addSuggestion(parsed.data, user, new Date())
  );
};

// suggestAgainAction — suggest a played song again from the Played tab; it
// starts with the author's upvote (SONG-7)
export const suggestAgainAction = async (
  input: unknown
): Promise<SuggestSongResult> => {
  const parsed = songIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  const user = await getCurrentUser();
  if (!(user && canVote(user.role))) {
    return { ok: false, error: "Only approved members can suggest songs" };
  }
  return toSuggestSongResult(
    await suggestAgain(parsed.data.songId, user, new Date())
  );
};
