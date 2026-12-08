// Queries and business logic for the sessions module. Server-only: never import this from a client component.
import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  like,
  lt,
  ne,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import type { SQL, SQLWrapper } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";

import type { SlotPerson } from "@/components/slot/slot-state";
import type { YearMonth } from "@/lib/calendar";
import { catalogProvider } from "@/modules/songs/catalog/provider";
import { findOrCreateSong, lookUpSong } from "@/modules/songs/club-songs";
import type { NewSong } from "@/modules/songs/club-songs";
import { isUpcoming } from "@/modules/songs/lib/agenda";
import { toVotedSong } from "@/modules/songs/lib/rows";
import type { SuggestSongInput } from "@/modules/songs/schemas";
import {
  canManageSession,
  canManageSessions,
  canSeeAllSessions,
} from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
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

import { selectInMonth, toPastSession, toUpcomingSession } from "./lib/list";
import { cancelledSessionEmails, removedSongEmails } from "./lib/notifications";
import type { LostSignup, Recipient } from "./lib/notifications";
import {
  byQueueOrder,
  toEditableSession,
  toSessionDetail,
  toSessionSummary,
} from "./lib/rows";
import type { SlotRow } from "./lib/rows";
import { joinQueue, leaveQueue, signOut, signUp } from "./lib/sign-ups";
import type { SignUpResult } from "./lib/sign-ups";
import { markViewer } from "./lib/slots";
import { toVenueShort } from "./lib/venue";
import { MANAGED_SESSIONS_PAGE_SIZE } from "./schemas";
import type {
  ManagedSessionSort,
  ManagedSessionsFilters,
  SessionFormInput,
  SlotChange,
  SlotChangeInput,
} from "./schemas";
import {
  fromClubLocal,
  hasStarted,
  isEditable,
  nextState,
  toClubLocal,
} from "./state";
import type { SessionAction } from "./state";
import type {
  AgendaSong,
  EditableSession,
  ManagedSession,
  ManagedSessionsPage,
  PastSession,
  SessionDetail,
  SessionState,
  SessionSummary,
  SetlistSlot,
  SetlistSongSession,
  UpcomingSession,
} from "./types";

// JamSessionRelations — the `with` option of a jam session query
type JamSessionRelations = NonNullable<
  Parameters<typeof db.query.jamSession.findFirst>[0]
>["with"];

// withSetlist — the relations a session detail loads
const withSetlist = {
  setlist: {
    orderBy: (item, { asc: ascending }) => ascending(item.position),
    with: {
      song: true,
      slots: {
        with: { category: true, signups: { with: { user: true } } },
      },
    },
  },
} as const satisfies JamSessionRelations;

export const getEditableSession = async (
  id: string
): Promise<EditableSession | undefined> => {
  const currentUser = await getCurrentUser();
  if (!canManageSessions(currentUser?.role)) {
    return undefined;
  }

  const row = await db.query.jamSession.findFirst({
    where: (session) => eq(session.id, id),
    with: withSetlist,
  });

  // Someone else's session looks like a missing one (JAM-11).
  return row && canManageSession(currentUser, row.managerId)
    ? toEditableSession(row)
    : undefined;
};

/**
 * The manager of a session (null when they deleted their account), or
 * undefined when there is no such session: for the checks of who may manage it.
 */
export const getSessionManagerId = async (
  id: string
): Promise<string | null | undefined> => {
  const [row] = await db
    .select({ managerId: jamSession.managerId })
    .from(jamSession)
    .where(eq(jamSession.id, id));
  return row?.managerId;
};

/**
 * Setlist candidates from the song agenda: the suggested songs, most-voted
 * first (JAM-2). Songs kept only as the club's copy, on setlists or played,
 * have no suggestion; the editor finds them by search instead.
 */
export const getSongAgenda = async (): Promise<AgendaSong[]> => {
  const rows = await db.query.songSuggestion.findMany({
    with: { song: true, votes: { columns: { userId: true } } },
  });
  return rows.map(toVotedSong).toSorted((a, b) => b.votes - a.votes);
};

// hiddenDrafts — the condition that hides drafts from viewers who can't see
// them: a draft shows only to its manager and to admins (section 4, JAM-11)
const hiddenDrafts = (viewer: CurrentUser | undefined) => {
  const published = ne(jamSession.status, "DRAFT");
  if (!viewer || canSeeAllSessions(viewer.role)) {
    return viewer ? undefined : published;
  }
  return canManageSessions(viewer.role)
    ? or(published, eq(jamSession.managerId, viewer.id))
    : published;
};

// performerIdsSql — users signed up to play a setlist item, as a JSON array
const performerIdsSql = sql<string>`(select json_group_array(distinct ps.user_id) from performer_signup ps join slot s on s.id = ps.slot_id where s.setlist_item_id = ${setlistItem.id})`;

// getSetlistSongSessions — every song on the setlist of a session that isn't
// cancelled (cancelling clears the setlist anyway), drafts included, with its
// performers, for song agenda rules that must not depend on who asks. Filter
// with `isVisibleTo` before showing a session to the viewer.
export const getSetlistSongSessions = async (): Promise<
  SetlistSongSession[]
> => {
  const rows = await db
    .select({
      songId: setlistItem.songId,
      sessionId: jamSession.id,
      title: jamSession.title,
      startsAt: jamSession.startsAt,
      status: jamSession.status,
      performerIds: performerIdsSql,
    })
    .from(setlistItem)
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .where(ne(jamSession.status, "CANCELLED"));
  return rows.map(({ startsAt, performerIds, ...row }) => ({
    ...row,
    startsAt: startsAt.toISOString(),
    performerIds: JSON.parse(performerIds) as string[],
  }));
};

// getSessionDetail — session with its setlist and slots, the viewer marked
export const getSessionDetail = cache(
  async (id: string, viewer?: CurrentUser): Promise<SessionDetail | null> => {
    const row = await db.query.jamSession.findFirst({
      where: and(eq(jamSession.id, id), hiddenDrafts(viewer)),
      with: withSetlist,
    });
    if (!row) {
      return null;
    }
    // A cancelled session is kept only so a saved link still finds it, without
    // a setlist (cancelling deletes it; older rows may still have one).
    const detail = toSessionDetail(row);
    return markViewer(
      row.status === "CANCELLED" ? { ...detail, setlist: [] } : detail,
      viewer?.id
    );
  }
);

// getNextSession — the next published session, with its sign-up counts
export const getNextSession = async (
  now: Date
): Promise<UpcomingSession | null> => {
  const row = await db.query.jamSession.findFirst({
    where: and(
      gte(jamSession.startsAt, now),
      notInArray(jamSession.status, ["DRAFT", "CANCELLED"])
    ),
    orderBy: asc(jamSession.startsAt),
    with: withSetlist,
  });
  return row ? toUpcomingSession(toSessionDetail(row)) : null;
};

// PAST_SESSIONS_TAG — cache tag of the finished sessions
export const PAST_SESSIONS_TAG = "past-sessions";

// getPastSessions — the latest finished sessions with their setlists
export const getPastSessions = async (
  limit: number
): Promise<PastSession[]> => {
  "use cache";
  cacheLife("days");
  cacheTag(PAST_SESSIONS_TAG);

  const rows = await db.query.jamSession.findMany({
    where: eq(jamSession.status, "FINISHED"),
    orderBy: desc(jamSession.startsAt),
    limit,
    with: withSetlist,
  });

  return rows.map((row) => toPastSession(toSessionDetail(row)));
};

const DAY_MS = 24 * 60 * 60 * 1000;

// getSessionsInMonth — sessions the viewer may see that start in the month
export const getSessionsInMonth = async (
  month: YearMonth,
  viewer?: CurrentUser
): Promise<SessionSummary[]> => {
  const from = new Date(Date.UTC(month.year, month.month - 1, 1) - DAY_MS);
  const to = new Date(Date.UTC(month.year, month.month, 1) + DAY_MS);
  const rows = await db
    .select()
    .from(jamSession)
    .where(
      and(
        gte(jamSession.startsAt, from),
        lt(jamSession.startsAt, to),
        hiddenDrafts(viewer)
      )
    );
  return selectInMonth(rows.map(toSessionSummary), month);
};

// getUpcomingSessions — the next sessions the viewer may see
export const getUpcomingSessions = async ({
  now,
  limit,
  viewer,
}: {
  now: Date;
  limit: number;
  viewer?: CurrentUser;
}): Promise<SessionSummary[]> => {
  const rows = await db
    .select()
    .from(jamSession)
    .where(
      and(
        gte(jamSession.startsAt, now),
        ne(jamSession.status, "CANCELLED"),
        hiddenDrafts(viewer)
      )
    )
    .orderBy(asc(jamSession.startsAt))
    .limit(limit);
  return rows.map(toSessionSummary);
};

// ─── Creating, saving and state changes (JAM-1 … JAM-9) ───

// Tx — a transaction, or the db itself for reads outside one
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** A rule broken by a save or a state change, shown to the manager as is. */
export class SessionChangeError extends Error {
  override name = "SessionChangeError";
}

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
const removeSetlistSuggestions = async (tx: Tx, sessionId: string) => {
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

// sessionPeople — everyone with a place in the session: performers, substitutes and listeners
const sessionPeople = async (
  tx: Tx,
  sessionId: string
): Promise<Recipient[]> => {
  const performers = await tx
    .select({
      userId: userTable.id,
      email: userTable.email,
      name: userTable.name,
    })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(setlistItem, eq(setlistItem.id, slot.setlistItemId))
    .innerJoin(userTable, eq(userTable.id, performerSignup.userId))
    .where(eq(setlistItem.sessionId, sessionId));
  const listeners = await tx
    .select({
      userId: userTable.id,
      email: userTable.email,
      name: userTable.name,
    })
    .from(listenerRegistration)
    .innerJoin(userTable, eq(userTable.id, listenerRegistration.userId))
    .where(eq(listenerRegistration.sessionId, sessionId));
  return [...performers, ...listeners];
};

// cancelSession — a draft is deleted for good; a published session becomes
// CANCELLED without a setlist, everyone is signed out of it and emailed (JAM-9)
const cancelSession = async (
  tx: Tx,
  session: { id: string; title: string; startsAt: Date; status: string }
) => {
  if (session.status === "DRAFT") {
    // Its instruments, setlist and slots go with it (ON DELETE CASCADE).
    await tx.delete(jamSession).where(eq(jamSession.id, session.id));
    return [];
  }
  // Who to tell first: the setlist and its sign-ups are deleted next.
  const people = await sessionPeople(tx, session.id);
  // A cancelled session has no setlist; its slots and performers' sign-ups
  // go with the items (ON DELETE CASCADE).
  await tx.delete(setlistItem).where(eq(setlistItem.sessionId, session.id));
  await tx
    .delete(listenerRegistration)
    .where(eq(listenerRegistration.sessionId, session.id));
  await tx
    .update(jamSession)
    .set({ status: "CANCELLED" })
    .where(eq(jamSession.id, session.id));
  return cancelledSessionEmails(session, people);
};

// changeSessionState — publish, close or reopen sign-ups, finish or cancel
// (section 4 of the requirements); returns the new state, or null when a
// draft was deleted. Publishing removes the suggestions of the setlist's
// songs in the same transaction (SONG-6, NFR-3).
export const changeSessionState = async (
  id: string,
  action: SessionAction,
  now: Date
): Promise<SessionState | null> => {
  const { next, emails } = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(jamSession)
      .where(eq(jamSession.id, id));
    if (!session) {
      throw new SessionChangeError("Session not found");
    }
    const state = nextState(session.status, action);
    if (!state) {
      throw new SessionChangeError(
        "This change isn't possible in the session's state"
      );
    }
    if (
      action === "finish" &&
      !hasStarted(toClubLocal(session.startsAt), now)
    ) {
      throw new SessionChangeError(
        "A session can be finished only after it starts"
      );
    }
    if (action === "cancel") {
      const cancelled = await cancelSession(tx, session);
      return {
        next: session.status === "DRAFT" ? null : state,
        emails: cancelled,
      };
    }
    await tx
      .update(jamSession)
      .set({ status: state })
      .where(eq(jamSession.id, id));
    if (action === "publish") {
      await removeSetlistSuggestions(tx, id);
    }
    return { next: state, emails: [] };
  });
  await sendEmails(emails);
  return next;
};

// Transaction — a database transaction
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// toSlotPerson — the user as shown in a slot
const toSlotPerson = (user: CurrentUser): SlotPerson => {
  const [name = user.name, ...rest] = user.name.split(" ");
  return { id: user.id, name, surname: rest.join(" ") };
};

// saveSlot — stores a slot's players and queue as its sign-ups: one queue,
// players first. Who plays follows from the position and the capacity.
const saveSlot = async (
  tx: Transaction,
  row: SlotRow,
  { players, queue }: SetlistSlot
) => {
  const signups = [...players, ...queue].map(({ id }, position) => ({
    userId: id,
    position,
  }));

  const kept = new Set(signups.map(({ userId }) => userId));
  const gone = row.signups
    .filter(({ userId }) => !kept.has(userId))
    .map(({ id }) => id);

  if (gone.length > 0) {
    await tx.delete(performerSignup).where(inArray(performerSignup.id, gone));
  }
  if (signups.length > 0) {
    await tx
      .insert(performerSignup)
      .values(signups.map((signup) => ({ ...signup, slotId: row.id })))
      .onConflictDoUpdate({
        target: [performerSignup.slotId, performerSignup.userId],
        set: { position: sql`excluded.position` },
      });
  }
};

// changeSlotSignUp — signs the user up or out of a slot, or in or out of its queue (SIGN-1…3)
export const changeSlotSignUp = async (
  { kind, sessionId, ...ref }: SlotChangeInput,
  user: CurrentUser
): Promise<SignUpResult> =>
  await db.transaction(async (tx): Promise<SignUpResult> => {
    const row = await tx.query.jamSession.findFirst({
      where: and(eq(jamSession.id, sessionId), hiddenDrafts(user)),
      with: withSetlist,
    });
    if (!row) {
      return { ok: false, reason: "notFound" };
    }

    const session = toSessionDetail(row);
    const changes: Record<SlotChange, () => SignUpResult> = {
      signUp: () => signUp(session, ref, toSlotPerson(user)),
      signOut: () => signOut(session, ref, user.id),
      joinQueue: () => joinQueue(session, ref, toSlotPerson(user)),
      leaveQueue: () => leaveQueue(session, ref, user.id),
    };
    const result = changes[kind]();

    const slotRow = row.setlist
      .find((item) => item.id === ref.itemId)
      ?.slots.find((stored) => stored.category.name === ref.instrument);
    const changed = session.setlist
      .find((item) => item.id === ref.itemId)
      ?.slots.find((candidate) => candidate.instrument === ref.instrument);
    if (result.ok && slotRow && changed) {
      await saveSlot(tx, slotRow, changed);
    }
    return result;
  });

// ─── Sessions management page (#55) ───

// The columns the management table counts, one subquery each.
const songCountSql = sql<number>`(select count(*) from setlist_item si where si.session_id = ${jamSession.id})`;
const totalPlacesSql = sql<number>`(select coalesce(sum(s.capacity), 0) from slot s join setlist_item si on si.id = s.setlist_item_id where si.session_id = ${jamSession.id})`;
// Who plays or attends isn't stored: a slot has min(sign-ups, capacity)
// players, a session min(registrations, listener capacity) listeners.
const filledPlacesSql = sql<number>`(select coalesce(sum(min(s.capacity, (select count(*) from performer_signup ps where ps.slot_id = s.id))), 0) from slot s join setlist_item si on si.id = s.setlist_item_id where si.session_id = ${jamSession.id})`;
const listenerCountSql = sql<number>`min(${jamSession.listenerCapacity}, (select count(*) from listener_registration lr where lr.session_id = ${jamSession.id}))`;

// Escapes LIKE wildcards so a search for "100%" finds just that.
const escapeLike = (text: string) => text.replaceAll(/[\\%_]/gu, "\\$&");

// Status in the order of the session's lifecycle, not alphabetically.
const statusOrderSql = sql<number>`case ${jamSession.status} when 'DRAFT' then 0 when 'SIGNUPS_OPEN' then 1 when 'SIGNUPS_CLOSED' then 2 when 'FINISHED' then 3 else 4 end`;

const SORT_COLUMNS: Record<ManagedSessionSort, SQLWrapper[]> = {
  title: [sql`${jamSession.title} collate nocase`],
  date: [jamSession.startsAt],
  status: [statusOrderSql],
  manager: [
    sql`${userTable.surname} collate nocase`,
    sql`${userTable.name} collate nocase`,
  ],
  songs: [songCountSql],
  slots: [filledPlacesSql],
  listeners: [listenerCountSql],
};

// managedSessionsOrder — the chosen column (ties by date), or by default
// upcoming first (soonest on top), then past ones (latest on top)
const managedSessionsOrder = (
  { sort, dir }: ManagedSessionsFilters,
  now: Date
) => {
  if (sort) {
    const by = dir === "asc" ? asc : desc;
    return [
      ...SORT_COLUMNS[sort].map((column) => by(column)),
      by(jamSession.startsAt),
    ];
  }
  const upcoming = sql`case when ${jamSession.startsAt} >= ${now.getTime()} then 0 else 1 end`;
  return [
    upcoming,
    sql`case when ${upcoming} = 0 then ${jamSession.startsAt} end asc`,
    desc(jamSession.startsAt),
  ];
};

// managedSessions — sessions with their manager and the counts the
// management views show; page or limit it before awaiting
const managedSessions = (where: SQL | undefined, orderBy: SQL[]) =>
  db
    .select({
      session: jamSession,
      managerName: userTable.name,
      managerSurname: userTable.surname,
      songCount: songCountSql,
      totalPlaces: totalPlacesSql,
      filledPlaces: filledPlacesSql,
      listenerCount: listenerCountSql,
    })
    .from(jamSession)
    .leftJoin(userTable, eq(userTable.id, jamSession.managerId))
    .where(where)
    .orderBy(...orderBy)
    .$dynamic();

type ManagedSessionRow = Awaited<ReturnType<typeof managedSessions>>[number];

const toManagedSessions = (rows: ManagedSessionRow[]): ManagedSession[] =>
  rows.map((row) => ({
    ...toSessionSummary(row.session),
    manager:
      row.managerName === null
        ? null
        : `${row.managerName} ${row.managerSurname ?? ""}`.trim(),
    songCount: Number(row.songCount),
    totalPlaces: Number(row.totalPlaces),
    filledPlaces: Number(row.filledPlaces),
    listenerCount: Number(row.listenerCount),
    listenerCapacity: row.session.listenerCapacity,
  }));

// listSessionsForManagement — every session matching the filters, in the
// chosen order (see managedSessionsOrder); filtered, sorted and paged in SQL
export const listSessionsForManagement = async (
  filters: ManagedSessionsFilters,
  viewer: CurrentUser,
  now: Date
): Promise<ManagedSessionsPage> => {
  // Second check next to the data: the page checks too, to show notFound().
  // Managers have My sessions instead (JAM-11).
  if (!canSeeAllSessions(viewer.role)) {
    throw new Error("Only admins can list all sessions");
  }
  const where = and(
    filters.status === "all"
      ? undefined
      : eq(jamSession.status, filters.status),
    filters.time === "upcoming" ? gte(jamSession.startsAt, now) : undefined,
    filters.time === "past" ? lt(jamSession.startsAt, now) : undefined,
    filters.manager === "mine"
      ? eq(jamSession.managerId, viewer.id)
      : undefined,
    filters.q
      ? like(jamSession.title, sql`${`%${escapeLike(filters.q)}%`} escape '\\'`)
      : undefined
  );

  const [{ total } = { total: 0 }] = await db
    .select({ total: count() })
    .from(jamSession)
    .where(where);
  const pageCount = Math.max(1, Math.ceil(total / MANAGED_SESSIONS_PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);

  const sessions = await managedSessions(
    where,
    managedSessionsOrder(filters, now)
  )
    .limit(MANAGED_SESSIONS_PAGE_SIZE)
    .offset((page - 1) * MANAGED_SESSIONS_PAGE_SIZE)
    .then(toManagedSessions);
  return { sessions, total, page, pageCount };
};

// listMySessions — upcoming sessions for the My sessions page, soonest first:
// a manager sees the ones they manage, an admin every session (cancelled
// ones drop out, as on My jams)
export const listMySessions = async (
  viewer: CurrentUser,
  now: Date
): Promise<ManagedSession[]> => {
  if (!canManageSessions(viewer.role)) {
    throw new Error("Only managers and admins have sessions of their own");
  }
  const rows = await managedSessions(
    and(
      gte(jamSession.startsAt, now),
      ne(jamSession.status, "CANCELLED"),
      canSeeAllSessions(viewer.role)
        ? undefined
        : eq(jamSession.managerId, viewer.id)
    ),
    [asc(jamSession.startsAt)]
  );
  return toManagedSessions(rows);
};
