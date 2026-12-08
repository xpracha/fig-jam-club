// Creating and saving sessions and their setlists (JAM-1 … JAM-8).
import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";

import { catalogProvider } from "@/modules/songs/catalog/provider";
import { findOrCreateSong, lookUpSong } from "@/modules/songs/club-songs";
import type { NewSong } from "@/modules/songs/club-songs";
import { isUpcoming } from "@/modules/songs/lib/agenda";
import type { SuggestSongInput } from "@/modules/songs/schemas";
import { db } from "@/server/db";
import type { Tx } from "@/server/db/helpers";
import {
  jamSession,
  listenerRegistration,
  performerSignup,
  setlistItem,
  slot,
  song,
  songSuggestion,
  user as userTable,
} from "@/server/db/schema";
import { sendEmails } from "@/server/email";

import { removedSongEmails } from "../lib/notifications";
import type { LostSignup } from "../lib/notifications";
import { byQueueOrder } from "../lib/rows";
import { toVenueShort } from "../lib/venue";
import type { SessionFormInput } from "../schemas";
import { fromClubLocal, isEditable } from "../state";
import { SessionChangeError } from "./shared";

// toSessionValues — the form's session details as a jam_session row
const toSessionValues = (input: SessionFormInput) => ({
  title: input.title,
  theme: input.theme || null,
  description: input.description || null,
  startsAt: fromClubLocal(input.startsAt),
  venue: input.venue,
  venueShort: toVenueShort(input.venue),
  listenerCapacity: input.listenerCapacity,
});

// lostSignups — the performers signed up on setlist items, with their song
const lostSignups = async (
  tx: Tx,
  itemIds: string[]
): Promise<LostSignup[]> => {
  if (itemIds.length === 0) {
    return [];
  }
  const rows = await tx
    .select({
      userId: userTable.id,
      email: userTable.email,
      name: userTable.name,
      songTitle: song.title,
      sessionTitle: jamSession.title,
      startsAt: jamSession.startsAt,
    })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(setlistItem, eq(setlistItem.id, slot.setlistItemId))
    .innerJoin(song, eq(song.id, setlistItem.songId))
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .innerJoin(userTable, eq(userTable.id, performerSignup.userId))
    .where(inArray(setlistItem.id, itemIds));
  return rows;
};

// lookUpSetlistSongs — the setlist's music catalog tracks (looked up on the
// server, NFR-2) and manual songs, in setlist order; null for songs the club
// already has. Runs before the save's transaction, so the catalog isn't
// asked while the database is locked.
const lookUpSetlistSongs = (
  setlist: SessionFormInput["setlist"]
): Promise<(NewSong | null)[]> =>
  Promise.all(
    setlist.map(async (item) => {
      if (item.source === "song") {
        return null;
      }
      const input: SuggestSongInput =
        item.source === "catalog"
          ? { source: "catalog", externalId: item.externalId }
          : {
              source: "manual",
              title: item.title,
              artist: item.artist,
              link: item.link ?? "",
              genre: item.genre ?? "",
            };
      const found = await lookUpSong(input).catch((error: unknown) => {
        console.error("Music catalog lookup failed", error);
        throw new SessionChangeError(
          `${catalogProvider.name} isn't answering. Try again later, or add the song manually.`
        );
      });
      if (!found) {
        throw new SessionChangeError(
          `“${item.title}” wasn't found on ${catalogProvider.name}`
        );
      }
      return found;
    })
  );

// resolveSetlistSongs — the club's song id of every setlist song, in order.
// Songs the club already has must still exist; catalog tracks and manual songs
// are found in the club's songs or added there, without a suggestion (JAM-2,
// SONG-3). One at a time, so the same new song twice gets one id.
const resolveSetlistSongs = async (
  tx: Tx,
  setlist: SessionFormInput["setlist"],
  lookedUp: (NewSong | null)[]
): Promise<string[]> => {
  const knownIds = setlist.flatMap((item) =>
    item.source === "song" ? [item.songId] : []
  );
  const stored =
    knownIds.length === 0
      ? []
      : await tx
          .select({ id: song.id })
          .from(song)
          .where(inArray(song.id, knownIds));
  const missing = setlist.find(
    (item) =>
      item.source === "song" && !stored.some((row) => row.id === item.songId)
  );
  if (missing) {
    throw new SessionChangeError(`“${missing.title}” no longer exists`);
  }

  const songIds: string[] = [];
  for (const [index, item] of setlist.entries()) {
    const newSong = lookedUp[index];
    if (item.source === "song") {
      songIds.push(item.songId);
    } else if (newSong) {
      // oxlint-disable-next-line no-await-in-loop -- one at a time, see above
      songIds.push(await findOrCreateSong(tx, newSong));
    } else {
      throw new Error(`“${item.title}” wasn't looked up`);
    }
  }
  return songIds;
};

// saveSetlist — makes the session's setlist match the form. Items still on it
// keep their slots and sign-ups; new ones get a slot per offered instrument
// (JAM-3, until slots are set per song in #92); removed ones go with their
// slots and sign-ups, which are returned.
const saveSetlist = async (
  tx: Tx,
  sessionId: string,
  input: SessionFormInput,
  lookedUp: (NewSong | null)[]
): Promise<LostSignup[]> => {
  const songIds = await resolveSetlistSongs(tx, input.setlist, lookedUp);
  if (new Set(songIds).size !== songIds.length) {
    throw new SessionChangeError("A song can be on the setlist only once");
  }

  const existing = await tx
    .select({ id: setlistItem.id, songId: setlistItem.songId })
    .from(setlistItem)
    .where(eq(setlistItem.sessionId, sessionId));
  const removedIds = existing
    .filter((item) => !songIds.includes(item.songId))
    .map((item) => item.id);
  const lost = await lostSignups(tx, removedIds);
  if (removedIds.length > 0) {
    await tx.delete(setlistItem).where(inArray(setlistItem.id, removedIds));
  }

  const rows = input.setlist.map((item, index) => ({
    sessionId,
    songId: songIds[index] as string,
    position: index + 1,
    songKey: item.songKey || null,
    tempo: item.bpm ?? null,
  }));
  const keptId = (songId: string) =>
    existing.find((item) => item.songId === songId)?.id;
  // (session_id, position) is unique, so reordering would collide midway
  // (swapping two songs): move the kept items to negative positions first.
  await tx
    .update(setlistItem)
    .set({ position: sql`-${setlistItem.position}` })
    .where(eq(setlistItem.sessionId, sessionId));
  await Promise.all(
    rows.flatMap((row) => {
      const id = keptId(row.songId);
      return id
        ? [tx.update(setlistItem).set(row).where(eq(setlistItem.id, id))]
        : [];
    })
  );

  const newRows = rows.filter((row) => keptId(row.songId) === undefined);
  if (newRows.length === 0) {
    return lost;
  }
  const added = await tx
    .insert(setlistItem)
    .values(newRows)
    .returning({ id: setlistItem.id });
  const slots = added.flatMap(({ id }) =>
    input.instrumentIds.map((categoryId) => ({
      setlistItemId: id,
      categoryId,
    }))
  );
  if (slots.length > 0) {
    await tx.insert(slot).values(slots);
  }
  return lost;
};

// removeSetlistSuggestions — the suggestions of the session's songs, with
// their votes (ON DELETE CASCADE): once its setlist is published, a song
// leaves the Suggestions for "On setlist" (SONG-6)
export const removeSetlistSuggestions = async (tx: Tx, sessionId: string) => {
  await tx
    .delete(songSuggestion)
    .where(
      inArray(
        songSuggestion.songId,
        tx
          .select({ songId: setlistItem.songId })
          .from(setlistItem)
          .where(eq(setlistItem.sessionId, sessionId))
      )
    );
};

// knownUserId — the user's id if they have an account row, else null
const knownUserId = async (tx: Tx, userId: string | undefined) => {
  if (!userId) {
    return null;
  }
  const [found] = await tx
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.id, userId));
  return found?.id ?? null;
};

// createSession — a new draft with its instruments and setlist (JAM-1)
export const createSession = async (
  input: SessionFormInput,
  managerId: string | undefined
): Promise<string> => {
  const lookedUp = await lookUpSetlistSongs(input.setlist);
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(jamSession)
      .values({
        ...toSessionValues(input),
        status: "DRAFT",
        managerId: await knownUserId(tx, managerId),
      })
      .returning({ id: jamSession.id });
    const { id } = row as { id: string };
    await saveSetlist(tx, id, input, lookedUp);
    return id;
  });
};

// updateSession — saves the editor; performers of removed songs are told,
// unless the session is still a draft (JAM-8). Songs added to a published
// setlist lose their suggestions, as on publishing (SONG-6).
export const updateSession = async (
  id: string,
  input: SessionFormInput
): Promise<void> => {
  const lookedUp = await lookUpSetlistSongs(input.setlist);
  const lost = await db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        status: jamSession.status,
        listenerCapacity: jamSession.listenerCapacity,
      })
      .from(jamSession)
      .where(eq(jamSession.id, id));
    if (!current) {
      throw new SessionChangeError("Session not found");
    }
    if (!isEditable(current.status)) {
      throw new SessionChangeError(
        "Finished and cancelled sessions can't be edited"
      );
    }
    const values = toSessionValues(input);
    await tx.update(jamSession).set(values).where(eq(jamSession.id, id));
    await signOutListenersOver(
      tx,
      id,
      input.listenerCapacity,
      current.listenerCapacity
    );
    const removed = await saveSetlist(tx, id, input, lookedUp);
    if (current.status === "DRAFT") {
      return [];
    }
    // A session that already started has played its songs: they may be
    // suggested again, so saving it keeps those suggestions (SONG-7).
    if (
      isUpcoming(
        { status: current.status, startsAt: values.startsAt.toISOString() },
        new Date()
      )
    ) {
      await removeSetlistSuggestions(tx, id);
    }
    return removed;
  });
  await sendEmails(removedSongEmails(lost));
};

// signOutListenersOver — lowering the listener capacity signs out the
// listeners who no longer fit; the waitlist keeps its place, so nobody on it
// moves ahead of them (LIST-2). No email for now.
const signOutListenersOver = async (
  tx: Tx,
  sessionId: string,
  capacity: number,
  previousCapacity: number
) => {
  if (capacity >= previousCapacity) {
    return;
  }
  const queue = await tx
    .select({
      userId: listenerRegistration.userId,
      position: listenerRegistration.position,
      createdAt: listenerRegistration.createdAt,
    })
    .from(listenerRegistration)
    .where(eq(listenerRegistration.sessionId, sessionId));
  const over = queue
    .toSorted(byQueueOrder)
    .slice(capacity, previousCapacity)
    .map((row) => row.userId);
  if (over.length > 0) {
    await tx
      .delete(listenerRegistration)
      .where(
        and(
          eq(listenerRegistration.sessionId, sessionId),
          inArray(listenerRegistration.userId, over)
        )
      );
  }
};
