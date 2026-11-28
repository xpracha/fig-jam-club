import { describe, expect, it } from "vitest";

import { getMockSession, MOCK_SESSIONS } from "../mock";
import type { SessionStatus, SessionSummary } from "../types";
import {
  canSeeDrafts,
  isPast,
  isVisibleTo,
  selectInMonth,
  selectUpcoming,
  toPastSession,
  toUpcomingSession,
} from "./list";

const session = (
  id: string,
  startsAt: string,
  status: SessionStatus = "SIGNUPS_OPEN"
): SessionSummary => ({
  id,
  title: id,
  startsAt,
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  status,
});

const ids = (sessions: SessionSummary[]) => sessions.map(({ id }) => id);

const NOW = new Date("2026-11-28T12:00:00+01:00");

describe("canSeeDrafts", () => {
  it.each([
    ["manager", true],
    ["admin", true],
    ["member", false],
    ["guest", false],
    [undefined, false],
  ] as const)("is %s → %s", (role, expected) => {
    expect(canSeeDrafts(role)).toBe(expected);
  });
});

describe("isVisibleTo", () => {
  const draft = session("draft", "2027-01-27T19:00:00+01:00", "DRAFT");

  it("hides drafts from members and anonymous visitors", () => {
    expect(isVisibleTo(draft, "member")).toBe(false);
    expect(isVisibleTo(draft, undefined)).toBe(false);
  });

  it("shows drafts to managers", () => {
    expect(isVisibleTo(draft, "manager")).toBe(true);
  });

  it("shows published and cancelled sessions to everyone", () => {
    for (const status of ["SIGNUPS_OPEN", "CANCELLED", "FINISHED"] as const) {
      expect(
        isVisibleTo(session("s", NOW.toISOString(), status), undefined)
      ).toBe(true);
    }
  });
});

describe("isPast", () => {
  it("is past once the session started, whatever its status", () => {
    expect(isPast(session("s", "2026-11-25T19:00:00+01:00"), NOW)).toBe(true);
    expect(isPast(session("s", "2026-12-02T19:00:00+01:00"), NOW)).toBe(false);
  });
});

describe("selectInMonth", () => {
  it("keeps sessions of the month in start order", () => {
    const result = selectInMonth(
      [
        session("late", "2026-10-28T19:00:00+01:00"),
        session("other-month", "2026-11-04T19:00:00+01:00"),
        session("early", "2026-10-14T19:00:00+02:00"),
      ],
      { year: 2026, month: 10 }
    );
    expect(ids(result)).toEqual(["early", "late"]);
  });

  it("uses the club time zone at month boundaries", () => {
    const halloweenLate = session("late", "2026-10-31T23:30:00Z");
    expect(
      ids(selectInMonth([halloweenLate], { year: 2026, month: 11 }))
    ).toEqual(["late"]);
  });
});

describe("selectUpcoming", () => {
  const sessions = [
    session("past", "2026-11-25T19:00:00+01:00", "FINISHED"),
    session("c", "2027-01-13T19:00:00+01:00", "SIGNUPS_CLOSED"),
    session("a", "2026-12-02T19:00:00+01:00"),
    session("cancelled", "2026-12-09T19:00:00+01:00", "CANCELLED"),
    session("b", "2026-12-16T19:00:00+01:00"),
    session("d", "2027-01-27T19:00:00+01:00", "DRAFT"),
  ];

  it("returns the next sessions in order, skipping past and cancelled", () => {
    expect(ids(selectUpcoming(sessions, NOW, 3))).toEqual(["a", "b", "c"]);
  });

  it("returns fewer when not enough are planned", () => {
    expect(ids(selectUpcoming(sessions, new Date("2027-01-20"), 3))).toEqual([
      "d",
    ]);
  });
});

describe("toUpcomingSession", () => {
  it("derives the counts from the setlist", () => {
    expect(toUpcomingSession(getMockSession("britpop-night"))).toMatchObject({
      songCount: 4,
      freeSlotCount: 7,
      musicianCount: 9,
    });
  });
});

describe("toPastSession", () => {
  it("lists the played songs in setlist order", () => {
    expect(toPastSession(getMockSession("90s-rock-jam")).setlist).toEqual([
      { title: "Smells Like Teen Spirit", artist: "Nirvana" },
      { title: "Zombie", artist: "The Cranberries" },
      { title: "Black Hole Sun", artist: "Soundgarden" },
    ]);
  });
});

describe("mock sessions", () => {
  it("have unique ids", () => {
    expect(new Set(ids(MOCK_SESSIONS)).size).toBe(MOCK_SESSIONS.length);
  });
});
