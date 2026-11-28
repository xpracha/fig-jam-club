// Mocked data until the sessions backend exists.
import type { SlotPerson } from "@/components/slot/slot-state";

import type {
  PastSession,
  SessionDetail,
  SetlistSlot,
  UpcomingSession,
} from "./types";

/** Matches the mocked signed-in user in users/server.ts. */
export const MOCK_CURRENT_USER_ID = "mock";

export const MOCK_NEXT_SESSION: UpcomingSession = {
  id: "britpop-night",
  title: "Britpop Night",
  startsAt: "2026-10-28T19:00:00+01:00",
  location: "FI MUNI, Room A217",
  signupsOpen: true,
  songCount: 4,
  freeSlotCount: 7,
  musicianCount: 13,
};

export const MOCK_PAST_SESSIONS: PastSession[] = [
  {
    id: "90s-rock-jam",
    title: "90s Rock Jam",
    startsAt: "2026-10-14T19:00:00+02:00",
    location: "FI MUNI, Room A217",
    setlist: [
      { title: "Smells Like Teen Spirit", artist: "Nirvana" },
      { title: "Zombie", artist: "The Cranberries" },
      { title: "Black Hole Sun", artist: "Soundgarden" },
    ],
  },
  {
    id: "indie-classics",
    title: "Indie Classics",
    startsAt: "2026-09-30T19:00:00+02:00",
    location: "FI MUNI, Room A217",
    setlist: [
      { title: "Mr. Brightside", artist: "The Killers" },
      { title: "Take Me Out", artist: "Franz Ferdinand" },
      { title: "Seven Nation Army", artist: "The White Stripes" },
    ],
  },
  {
    id: "welcome-jam",
    title: "Welcome Jam",
    startsAt: "2026-09-16T19:00:00+02:00",
    location: "FI MUNI, Room A217",
    setlist: [
      { title: "Valerie", artist: "Amy Winehouse" },
      { title: "Superstition", artist: "Stevie Wonder" },
      { title: "Hey Jude", artist: "The Beatles" },
    ],
  },
];

const performers = {
  demo: { id: MOCK_CURRENT_USER_ID, name: "Demo", surname: "Demovič" },
  lucie: { id: "user-lucie", name: "Lucie", surname: "Pokorná" },
  tomas: { id: "user-tomas", name: "Tomáš", surname: "Kovář" },
  jakub: { id: "user-jakub", name: "Jakub", surname: "Veselý" },
  eva: { id: "user-eva", name: "Eva", surname: "Malá" },
  adam: { id: "user-adam", name: "Adam", surname: "Říha" },
  marek: { id: "user-marek", name: "Marek", surname: "Svoboda" },
  ondrej: { id: "user-ondrej", name: "Ondřej", surname: "Hájek" },
  klara: { id: "user-klara", name: "Klára", surname: "Novotná" },
} satisfies Record<string, SlotPerson>;

const instruments = ["Microphone", "Guitar", "Bass", "Drums", "Keys"];

const slots = (...assigned: (SlotPerson | null)[]): SetlistSlot[] =>
  instruments.map((instrument, index) => {
    const player = assigned[index];
    return {
      instrument,
      capacity: 1,
      players: player ? [player] : [],
      queue: [],
    };
  });

export const MOCK_SESSION_DETAILS: SessionDetail[] = [
  {
    id: MOCK_NEXT_SESSION.id,
    title: MOCK_NEXT_SESSION.title,
    theme: "90s British guitar pop",
    description:
      "Grab an instrument slot on any song — each slot holds one musician. Arrangements are agreed on Discord.",
    startsAt: MOCK_NEXT_SESSION.startsAt,
    location: MOCK_NEXT_SESSION.location,
    status: "SIGNUPS_OPEN",
    setlist: [
      {
        id: 1,
        position: 1,
        song: { id: "1", title: "Wonderwall", artist: "Oasis" },
        slots: slots(
          performers.lucie,
          performers.tomas,
          performers.demo,
          performers.jakub,
          performers.eva
        ),
      },
      {
        id: 2,
        position: 2,
        song: { id: "2", title: "Song 2", artist: "Blur" },
        slots: slots(
          performers.adam,
          performers.marek,
          performers.ondrej,
          null,
          performers.eva
        ),
      },
      {
        id: 3,
        position: 3,
        song: { id: "3", title: "Common People", artist: "Pulp" },
        slots: slots(
          performers.klara,
          null,
          performers.demo,
          performers.jakub,
          null
        ),
      },
      {
        id: 4,
        position: 4,
        song: { id: "4", title: "Bitter Sweet Symphony", artist: "The Verve" },
        slots: slots(null, performers.tomas),
      },
    ],
  },
];
