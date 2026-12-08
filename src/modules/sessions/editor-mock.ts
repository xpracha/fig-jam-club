// Mocked data for the session editor until the sessions backend exists.
import type { AgendaSong, EditableSession } from "./types";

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
    listenerCount: 0,
    setlist: [
      {
        id: "superstition",
        title: "Superstition",
        artist: "Stevie Wonder",
        songKey: "C#m",
        bpm: 100,
        slots: [
          { categoryId: "vocals", capacity: 1 },
          { categoryId: "guitar", capacity: 1 },
          { categoryId: "bass", capacity: 1 },
          { categoryId: "drums", capacity: 1 },
          { categoryId: "keys", capacity: 1 },
        ],
      },
      {
        id: "september",
        title: "September",
        artist: "Earth, Wind & Fire",
        songKey: "A",
        bpm: 126,
        slots: [
          { categoryId: "vocals", capacity: 1 },
          { categoryId: "guitar", capacity: 1 },
          { categoryId: "bass", capacity: 1 },
          { categoryId: "drums", capacity: 1 },
        ],
      },
      {
        id: "aint-no-sunshine",
        title: "Ain't No Sunshine",
        artist: "Bill Withers",
        songKey: "Am",
        bpm: 78,
        slots: [
          { categoryId: "vocals", capacity: 1 },
          { categoryId: "guitar", capacity: 1 },
          { categoryId: "bass", capacity: 1 },
        ],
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
    listenerCount: 43,
    setlist: [
      {
        id: "wonderwall",
        title: "Wonderwall",
        artist: "Oasis",
        songKey: "F#m",
        bpm: 87,
        slots: [
          { categoryId: "vocals", capacity: 1, signedUp: 1 },
          { categoryId: "guitar", capacity: 1, signedUp: 1 },
          { categoryId: "bass", capacity: 1 },
          { categoryId: "drums", capacity: 1 },
        ],
      },
      {
        id: "common-people",
        title: "Common People",
        artist: "Pulp",
        songKey: "C",
        bpm: 144,
        slots: [
          { categoryId: "vocals", capacity: 1 },
          { categoryId: "guitar", capacity: 1 },
          { categoryId: "bass", capacity: 1 },
          { categoryId: "drums", capacity: 1 },
        ],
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
