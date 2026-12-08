import { describe, expect, it } from "vitest";

import { toEditableSession, toSessionDetail } from "./rows";
import type {
  EditableSessionRow,
  SetlistRow,
  SignupRow,
  SlotRow,
} from "./rows";

const CREATED = new Date("2026-11-01T10:00:00Z");

const setlistRow = (
  position: number,
  song: Partial<SetlistRow["song"]> & { id: string; title: string },
  overrides: Partial<SetlistRow> = {}
): SetlistRow => ({
  id: `item-${position}`,
  sessionId: "funk-soul-jam",
  songId: song.id,
  position,
  songKey: null,
  tempo: null,
  note: null,
  song: {
    artist: "Unknown",
    album: null,
    genre: null,
    coverUrl: null,
    externalSource: null,
    externalId: null,
    link: null,
    createdAt: CREATED,
    ...song,
  },
  slots: [],
  ...overrides,
});

const slotRow = (
  id: string,
  categoryId: string,
  name = categoryId,
  overrides: Partial<SlotRow> = {}
): SlotRow => ({
  id,
  setlistItemId: "item-1",
  categoryId,
  capacity: 1,
  category: { id: categoryId, name, active: true },
  signups: [],
  ...overrides,
});

// signupRow — a sign-up of `userId` at `position`, made `minute` minutes in
const signupRow = (
  userId: string,
  position: number,
  minute = 0
): SignupRow => ({
  id: `signup-${userId}`,
  slotId: "s1",
  userId,
  position,
  createdAt: new Date(CREATED.getTime() + minute * 60_000),
  user: {
    id: userId,
    name: userId,
    surname: "Test",
    email: `${userId}@example.com`,
    emailVerified: true,
    image: null,
    role: "member",
    accountStatus: "APPROVED",
    approvedAt: null,
    approvedBy: null,
    termsAcceptedAt: null,
    photoConsent: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
});

const ROW: EditableSessionRow = {
  id: "funk-soul-jam",
  title: "Funk & Soul Jam",
  theme: null,
  description: null,
  startsAt: new Date("2026-12-09T18:00:00Z"),
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  listenerCapacity: 40,
  status: "DRAFT",
  managerId: "user-tomas",
  createdAt: CREATED,
  updatedAt: CREATED,
  setlist: [
    setlistRow(
      1,
      {
        id: "song-superstition",
        title: "Superstition",
        artist: "Stevie Wonder",
        genre: "Funk",
      },
      {
        songKey: "C#m",
        tempo: 100,
        slots: [
          slotRow("s1", "vocals"),
          slotRow("s2", "bass", "bass", {
            signups: [signupRow("ana", 1), signupRow("ben", 2)],
          }),
        ],
      }
    ),
    setlistRow(2, {
      id: "song-september",
      title: "September",
      artist: "Earth, Wind & Fire",
      coverUrl: "https://example.com/september.jpg",
    }),
  ],
};

describe("toEditableSession", () => {
  it("maps a session row to the editor's model", () => {
    expect(toEditableSession(ROW, 12)).toEqual({
      id: "funk-soul-jam",
      state: "DRAFT",
      title: "Funk & Soul Jam",
      theme: "",
      description: "",
      startsAt: "2026-12-09T19:00",
      venue: "FI MUNI, Room A217",
      listenerCapacity: 40,
      listenerCount: 12,
      setlist: [
        {
          id: "song-superstition",
          title: "Superstition",
          artist: "Stevie Wonder",
          genre: "Funk",
          songKey: "C#m",
          bpm: 100,
          slots: [
            { categoryId: "vocals", capacity: 1, signedUp: 0 },
            { categoryId: "bass", capacity: 1, signedUp: 2 },
          ],
        },
        {
          id: "song-september",
          title: "September",
          artist: "Earth, Wind & Fire",
          coverUrl: "https://example.com/september.jpg",
          slots: [],
        },
      ],
    });
  });

  it("shows the start in Prague summer time", () => {
    const row = { ...ROW, startsAt: new Date("2026-06-10T17:30:00Z") };
    expect(toEditableSession(row, 0).startsAt).toBe("2026-06-10T19:30");
  });
});

describe("toSessionDetail", () => {
  it("puts vocals first and the other slots by instrument name", () => {
    const row = {
      ...ROW,
      setlist: [
        setlistRow(
          1,
          { id: "song-superstition", title: "Superstition" },
          {
            slots: [
              slotRow("s1", "id-keys", "Keys"),
              slotRow("s2", "id-drums", "Drums"),
              slotRow("s3", "id-cajon", "Cajón"),
              slotRow("s4", "id-vocals", "Vocals"),
              slotRow("s5", "id-bass", "Bass"),
            ],
          }
        ),
      ],
    };

    expect(
      toSessionDetail(row).setlist[0]?.slots.map((slot) => slot.instrument)
    ).toEqual(["Vocals", "Bass", "Cajón", "Drums", "Keys"]);
  });
});

const ids = (people: { id: string }[] | undefined) =>
  people?.map((person) => person.id);

const slotsOf = (slot: SlotRow) =>
  toSessionDetail({
    ...ROW,
    setlist: [
      setlistRow(
        1,
        { id: "song-superstition", title: "Superstition" },
        {
          slots: [slot],
        }
      ),
    ],
  }).setlist[0]?.slots[0];

describe("players and substitutes", () => {
  it("lets the first `capacity` sign-ups by position play, the rest queue", () => {
    const slot = slotsOf(
      slotRow("s1", "guitar", "Guitar", {
        capacity: 2,
        signups: [
          signupRow("dana", 3),
          signupRow("adam", 0),
          signupRow("cyril", 2),
          signupRow("bara", 1),
        ],
      })
    );
    expect(ids(slot?.players)).toEqual(["adam", "bara"]);
    expect(ids(slot?.queue)).toEqual(["cyril", "dana"]);
  });

  it("ignores gaps in the positions", () => {
    const slot = slotsOf(
      slotRow("s1", "guitar", "Guitar", {
        signups: [signupRow("bara", 7), signupRow("adam", 2)],
      })
    );
    expect(ids(slot?.players)).toEqual(["adam"]);
    expect(ids(slot?.queue)).toEqual(["bara"]);
  });

  it("breaks a tie in position by who came first", () => {
    const slot = slotsOf(
      slotRow("s1", "guitar", "Guitar", {
        signups: [signupRow("late", 0, 5), signupRow("early", 0, 1)],
      })
    );
    expect(ids(slot?.players)).toEqual(["early"]);
  });
});
