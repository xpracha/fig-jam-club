import { toZonedYearMonth } from "@/lib/calendar";
import type { YearMonth } from "@/lib/calendar";
import type { Role } from "@/modules/users/types";

import { CLUB_TIME_ZONE } from "../format";
import type {
  PastSession,
  SessionDetail,
  SessionSummary,
  UpcomingSession,
} from "../types";
import { countPlaces } from "./slots";

const DRAFT_VIEWERS: ReadonlySet<Role> = new Set(["manager", "admin"]);

// canSeeDrafts — whether a role may see DRAFT sessions
export const canSeeDrafts = (role: Role | undefined): boolean =>
  role !== undefined && DRAFT_VIEWERS.has(role);

// isVisibleTo — whether a session may be shown to a viewer with the role
export const isVisibleTo = (
  session: Pick<SessionSummary, "status">,
  role: Role | undefined
): boolean => session.status !== "DRAFT" || canSeeDrafts(role);

// isPast — whether a session started before now
export const isPast = (session: SessionSummary, now: Date): boolean =>
  new Date(session.startsAt).getTime() < now.getTime();

const byStart = (a: SessionSummary, b: SessionSummary) =>
  new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();

// selectInMonth — sessions starting in the month (club time zone), by start
export const selectInMonth = <T extends SessionSummary>(
  sessions: T[],
  month: YearMonth
): T[] =>
  sessions
    .filter((session) => {
      const start = toZonedYearMonth(session.startsAt, CLUB_TIME_ZONE);
      return start.year === month.year && start.month === month.month;
    })
    .toSorted(byStart);

// selectUpcoming — the next sessions from now on, without cancelled ones
export const selectUpcoming = <T extends SessionSummary>(
  sessions: T[],
  now: Date,
  limit: number
): T[] =>
  sessions
    .filter(
      (session) => session.status !== "CANCELLED" && !isPast(session, now)
    )
    .toSorted(byStart)
    .slice(0, limit);

// toSummary — the fields every session list shows
export const toSummary = ({
  id,
  title,
  startsAt,
  venue,
  venueShort,
  status,
}: SessionDetail): SessionSummary => ({
  id,
  title,
  startsAt,
  venue,
  venueShort,
  status,
});

// toUpcomingSession — summary with setlist and sign-up counts
export const toUpcomingSession = (session: SessionDetail): UpcomingSession => {
  const musicians = new Set(
    session.setlist.flatMap((item) =>
      item.slots.flatMap((slot) => slot.players.map((player) => player.id))
    )
  );
  return {
    ...toSummary(session),
    songCount: session.setlist.length,
    freeSlotCount: countPlaces(session.setlist).free,
    musicianCount: musicians.size,
  };
};

// toPastSession — summary with the songs that were played
export const toPastSession = (session: SessionDetail): PastSession => ({
  ...toSummary(session),
  setlist: session.setlist
    .toSorted((a, b) => a.position - b.position)
    .map(({ song }) => ({ title: song.title, artist: song.artist })),
});
