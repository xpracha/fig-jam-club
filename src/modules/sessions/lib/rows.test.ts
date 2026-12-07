import { describe, expect, it } from "vitest";

import { toEditableSession, toSessionDetail } from "./rows";
import type { EditableSessionRow, SetlistRow, SlotRow } from "./rows";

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
    previewUrl: null,
    externalSource: null,
    externalId: null,
    link: null,
    suggestedBy: null,
    createdAt: CREATED,
    ...song,
  },
  slots: [],
  ...overrides,
});

const slotRow = (
  id: string,
  instrumentId: string,
  name = instrumentId
): SlotRow => ({
  id,
  setlistItemId: "item-1",
  instrumentId,
  capacity: 1,
  instrument: {
    id: instrumentId,
    name,
    quantityAvailable: 1,
    active: true,
  },
  signups: [],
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
  instruments: [
    { sessionId: "funk-soul-jam", instrumentId: "vocals" },
    { sessionId: "funk-soul-jam", instrumentId: "bass" },
  ],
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
        slots: [slotRow("s1", "vocals"), slotRow("s2", "bass")],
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
    expect(toEditableSession(ROW)).toEqual({
      id: "funk-soul-jam",
      state: "DRAFT",
      title: "Funk & Soul Jam",
      theme: "",
      description: "",
      startsAt: "2026-12-09T19:00",
      venue: "FI MUNI, Room A217",
      listenerCapacity: 40,
      instrumentIds: ["vocals", "bass"],
      setlist: [
        {
          id: "song-superstition",
          title: "Superstition",
          artist: "Stevie Wonder",
          genre: "Funk",
          songKey: "C#m",
          bpm: 100,
          slotCount: 2,
        },
        {
          id: "song-september",
          title: "September",
          artist: "Earth, Wind & Fire",
          coverUrl: "https://example.com/september.jpg",
          slotCount: 0,
        },
      ],
    });
  });

  it("shows the start in Prague summer time", () => {
    const row = { ...ROW, startsAt: new Date("2026-06-10T17:30:00Z") };
    expect(toEditableSession(row).startsAt).toBe("2026-06-10T19:30");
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
