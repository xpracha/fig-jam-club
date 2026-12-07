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
  sql,
} from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";

import type { SlotPerson } from "@/components/slot/slot-state";
import type { YearMonth } from "@/lib/calendar";
import { findDuplicate } from "@/modules/songs/lib/agenda";
import { toVotedSong } from "@/modules/songs/lib/rows";
import { canManageSessions, canSeeDrafts } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import {
  jamSession,
  performerSignup,
  sessionInstrument,
  setlistItem,
  slot,
  song,
  user as userTable,
} from "@/server/db/schema";

import { selectInMonth, toPastSession, toUpcomingSession } from "./lib/list";
import {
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
import { fromClubLocal, isEditable } from "./state";
import type {
  AgendaSong,
  EditableSession,
  ManagedSession,
  ManagedSessionsPage,
  PastSession,
  SessionDetail,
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
        with: { instrument: true, signups: { with: { user: true } } },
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
    with: { instruments: true, ...withSetlist },
  });

  return row ? toEditableSession(row) : undefined;
};

/** Songs agenda, most-voted first. */
export const getSongAgenda = async (): Promise<AgendaSong[]> => {
  const rows = await db.query.song.findMany({ with: { votes: true } });
  return rows.map(toVotedSong).toSorted((a, b) => b.votes - a.votes);
};

// hiddenDrafts — the condition that hides drafts from viewers who can't see them
const hiddenDrafts = (viewer: CurrentUser | undefined) =>
  canSeeDrafts(viewer?.role) ? undefined : ne(jamSession.status, "DRAFT");

// getSetlistSongSessions — every song on the setlist of a session that isn't
// cancelled, drafts included, for song agenda rules that must not depend on
// who asks. Filter with `isVisibleTo` before showing a session to the viewer.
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
    })
    .from(setlistItem)
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .where(ne(jamSession.status, "CANCELLED"));
  return rows.map(({ startsAt, ...row }) => ({
    ...row,
    startsAt: startsAt.toISOString(),
  }));
};

// getSessionDetail — session with its setlist and slots, the viewer marked
export const getSessionDetail = cache(
  async (id: string, viewer?: CurrentUser): Promise<SessionDetail | null> => {
    const row = await db.query.jamSession.findFirst({
      where: and(eq(jamSession.id, id), hiddenDrafts(viewer)),
      with: withSetlist,
    });
    return row ? markViewer(toSessionDetail(row), viewer?.id) : null;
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

/** Song ids the editor gives songs added manually until they are saved. */
const isNewSongId = (songId: string) => songId.startsWith("new-");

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

// catalogueSongIds — the catalogue id of every setlist song, in order. Songs
// added manually are added to the catalogue, unless they're already there
// (SONG-2, SONG-3); agenda songs must still exist.
const catalogueSongIds = async (
  tx: Tx,
  setlist: SessionFormInput["setlist"]
): Promise<string[]> => {
  const catalogue = await tx
    .select({
      id: song.id,
      title: song.title,
      artist: song.artist,
      externalSource: song.externalSource,
      externalId: song.externalId,
    })
    .from(song);
  const missing = setlist.find(
    (item) =>
      !isNewSongId(item.songId) &&
      !catalogue.some((row) => row.id === item.songId)
  );
  if (missing) {
    throw new SessionChangeError(
      `“${missing.title}” is no longer in the song agenda`
    );
  }

  const known = (item: SessionFormInput["setlist"][number]) =>
    isNewSongId(item.songId)
      ? findDuplicate(catalogue, {
          externalSource: null,
          externalId: null,
          ...item,
        })?.id
      : item.songId;
  const toAdd = setlist.filter((item) => known(item) === undefined);
  // SQLite returns inserted rows in insertion order.
  const added =
    toAdd.length === 0
      ? []
      : await tx
          .insert(song)
          .values(
            toAdd.map((item) => ({
              title: item.title,
              artist: item.artist,
              genre: item.genre || null,
              link: item.link || null,
              // Put straight on a setlist, not suggested by anyone.
              suggestedBy: null,
            }))
          )
          .returning({ id: song.id });
  return setlist.map(
    (item) => known(item) ?? (added[toAdd.indexOf(item)] as { id: string }).id
  );
};

// saveSetlist — makes the session's setlist match the form. Items still on it
// keep their slots and sign-ups; new ones get a slot per offered instrument
// (JAM-3); removed ones go with their slots and sign-ups.
const saveSetlist = async (
  tx: Tx,
  sessionId: string,
  input: SessionFormInput
): Promise<void> => {
  const songIds = await catalogueSongIds(tx, input.setlist);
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
    return;
  }
  const added = await tx
    .insert(setlistItem)
    .values(newRows)
    .returning({ id: setlistItem.id });
  const slots = added.flatMap(({ id }) =>
    input.instrumentIds.map((instrumentId) => ({
      setlistItemId: id,
      instrumentId,
    }))
  );
  if (slots.length > 0) {
    await tx.insert(slot).values(slots);
  }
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
export const createSession = (
  input: SessionFormInput,
  managerId: string | undefined
): Promise<string> =>
  db.transaction(async (tx) => {
    const [row] = await tx
      .insert(jamSession)
      .values({
        ...toSessionValues(input),
        status: "DRAFT",
        managerId: await knownUserId(tx, managerId),
      })
      .returning({ id: jamSession.id });
    const { id } = row as { id: string };
    await tx.insert(sessionInstrument).values(
      input.instrumentIds.map((instrumentId) => ({
        sessionId: id,
        instrumentId,
      }))
    );
    await saveSetlist(tx, id, input);
    return id;
  });

// updateSession — saves the editor: details, offered instruments and setlist
export const updateSession = async (
  id: string,
  input: SessionFormInput
): Promise<void> => {
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ status: jamSession.status })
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
    await tx
      .update(jamSession)
      .set(toSessionValues(input))
      .where(eq(jamSession.id, id));
    await tx
      .delete(sessionInstrument)
      .where(eq(sessionInstrument.sessionId, id));
    await tx.insert(sessionInstrument).values(
      input.instrumentIds.map((instrumentId) => ({
        sessionId: id,
        instrumentId,
      }))
    );
    await saveSetlist(tx, id, input);
  });
};

// Transaction — a database transaction
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// toSlotPerson — the user as shown in a slot
const toSlotPerson = (user: CurrentUser): SlotPerson => {
  const [name = user.name, ...rest] = user.name.split(" ");
  return { id: user.id, name, surname: rest.join(" ") };
};

// saveSlot — stores a slot's players and queue as its sign-ups
const saveSlot = async (
  tx: Transaction,
  row: SlotRow,
  { players, queue }: SetlistSlot
) => {
  const signups = [
    ...players.map(({ id }, position) => ({
      userId: id,
      status: "PLAYING" as const,
      position,
    })),
    ...queue.map(({ id }, position) => ({
      userId: id,
      status: "SUBSTITUTE" as const,
      position,
    })),
  ];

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
        set: {
          status: sql`excluded.status`,
          position: sql`excluded.position`,
        },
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
      ?.slots.find((stored) => stored.instrument.name === ref.instrument);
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
const filledPlacesSql = sql<number>`(select count(*) from performer_signup ps join slot s on s.id = ps.slot_id join setlist_item si on si.id = s.setlist_item_id where si.session_id = ${jamSession.id} and ps.status = 'PLAYING')`;
const listenerCountSql = sql<number>`(select count(*) from listener_registration lr where lr.session_id = ${jamSession.id} and lr.status = 'ATTENDING')`;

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

// listSessionsForManagement — every session matching the filters, in the
// chosen order (see managedSessionsOrder); filtered, sorted and paged in SQL
export const listSessionsForManagement = async (
  filters: ManagedSessionsFilters,
  viewer: CurrentUser,
  now: Date
): Promise<ManagedSessionsPage> => {
  // Second check next to the data: the page checks too, to show notFound().
  if (!canManageSessions(viewer.role)) {
    throw new Error("Only managers and admins can list all sessions");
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

  const rows = await db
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
    .orderBy(...managedSessionsOrder(filters, now))
    .limit(MANAGED_SESSIONS_PAGE_SIZE)
    .offset((page - 1) * MANAGED_SESSIONS_PAGE_SIZE);

  const sessions = rows.map((row): ManagedSession => ({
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
  return { sessions, total, page, pageCount };
};
