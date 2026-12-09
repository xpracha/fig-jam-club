// Sessions management page and My sessions (#55).
import "server-only";
import { and, asc, count, desc, eq, gte, like, lt, ne, sql } from "drizzle-orm";
import type { SQL, SQLWrapper } from "drizzle-orm";

import { formatFullName } from "@/modules/users/format";
import {
  canManageSessions,
  canSeeAllSessions,
} from "@/modules/users/permissions";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { escapeLike } from "@/server/db/helpers";
import { jamSession, user as userTable } from "@/server/db/schema";

import { MANAGED_SESSIONS_PAGE_SIZE } from "../constants";
import { toSessionSummary } from "../lib/rows";
import type { ManagedSessionSort, ManagedSessionsFilters } from "../schemas";
import type { ManagedSession, ManagedSessionsPage } from "../types";

// The columns the management table counts, one subquery each.
const songCountSql = sql<number>`(select count(*) from setlist_item si where si.session_id = ${jamSession.id})`;
const totalPlacesSql = sql<number>`(select coalesce(sum(s.capacity), 0) from slot s join setlist_item si on si.id = s.setlist_item_id where si.session_id = ${jamSession.id})`;
// Who plays or attends isn't stored: a slot has min(sign-ups, capacity)
// players, a session min(registrations, listener capacity) listeners.
const filledPlacesSql = sql<number>`(select coalesce(sum(min(s.capacity, (select count(*) from performer_signup ps where ps.slot_id = s.id))), 0) from slot s join setlist_item si on si.id = s.setlist_item_id where si.session_id = ${jamSession.id})`;
const listenerCountSql = sql<number>`min(${jamSession.listenerCapacity}, (select count(*) from listener_registration lr where lr.session_id = ${jamSession.id}))`;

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
        : formatFullName({
            name: row.managerName,
            surname: row.managerSurname ?? "",
          }),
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
