// Mocked data for the session editor until the sessions backend exists.
import type { AgendaSong, EditableSession, Instrument } from "./types";

export const MOCK_INSTRUMENTS: Instrument[] = [
  { id: "vocals", name: "Vocals", active: true },
  { id: "guitar", name: "Guitar", active: true },
  { id: "bass", name: "Bass", active: true },
  { id: "drums", name: "Drums", active: true },
  { id: "keys", name: "Keys", active: true },
  { id: "sax", name: "Saxophone", active: true },
  { id: "violin", name: "Violin", active: false },
];

export const MOCK_EDITABLE_SESSIONS: EditableSession[] = [
  {
    id: "funk-soul-jam",
    state: "DRAFT",
    title: "Funk & Soul Jam",
    theme: "70s funk and soul grooves",
    description: "Bring your groove. Horns welcome on vocals slot.",
    startsAt: "2026-12-09T19:00",
    venue: "FI MUNI, Room A217",
    listenerCapacity: 40,
    instrumentIds: ["vocals", "guitar", "bass", "drums", "keys", "sax"],
    setlist: [
      {
        id: "superstition",
        title: "Superstition",
        artist: "Stevie Wonder",
        songKey: "C#m",
        bpm: 100,
        slotCount: 5,
      },
      {
        id: "september",
        title: "September",
        artist: "Earth, Wind & Fire",
        songKey: "A",
        bpm: 126,
        slotCount: 4,
      },
      {
        id: "aint-no-sunshine",
        title: "Ain't No Sunshine",
        artist: "Bill Withers",
        songKey: "Am",
        bpm: 78,
        slotCount: 3,
      },
    ],
  },
  {
    id: "britpop-night",
    state: "SIGNUPS_OPEN",
    title: "Britpop Night",
    theme: "Oasis, Blur, Pulp and friends",
    description: "Big choruses, loud guitars.",
    startsAt: "2026-10-28T19:00",
    venue: "FI MUNI, Room A217",
    listenerCapacity: 40,
    instrumentIds: ["vocals", "guitar", "bass", "drums"],
    setlist: [
      {
        id: "wonderwall",
        title: "Wonderwall",
        artist: "Oasis",
        songKey: "F#m",
        bpm: 87,
        slotCount: 4,
      },
      {
        id: "common-people",
        title: "Common People",
        artist: "Pulp",
        songKey: "C",
        bpm: 144,
        slotCount: 4,
      },
    ],
  },
];

/** Songs agenda, most-voted first. */
export const MOCK_AGENDA: AgendaSong[] = [
  {
    id: "superstition",
    title: "Superstition",
    artist: "Stevie Wonder",
    votes: 14,
  },
  { id: "le-freak", title: "Le Freak", artist: "Chic", votes: 11 },
  {
    id: "september",
    title: "September",
    artist: "Earth, Wind & Fire",
    votes: 9,
  },
  { id: "kiss", title: "Kiss", artist: "Prince", votes: 7 },
  {
    id: "aint-no-sunshine",
    title: "Ain't No Sunshine",
    artist: "Bill Withers",
    votes: 6,
  },
  { id: "valerie", title: "Valerie", artist: "Amy Winehouse", votes: 4 },
];
