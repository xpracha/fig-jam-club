// Mocked data until the sessions backend exists.
import type { SlotPerson } from "@/components/slot/slot-state";

import { toPastSession, toUpcomingSession } from "./lib/list";
import type { SessionDetail, SetlistItem, SetlistSlot } from "./types";

/** Matches the mocked signed-in user in users/server.ts. */
export const MOCK_CURRENT_USER_ID = "mock";

const VENUE = "FI MUNI, Room A217";
const VENUE_SHORT = "A217";

export const MOCK_PERFORMERS = {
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

// withQueues — slots with substitute queues set per instrument
const withQueues = (
  base: SetlistSlot[],
  queues: Record<string, SlotPerson[]>
): SetlistSlot[] =>
  base.map((slot) => ({ ...slot, queue: queues[slot.instrument] ?? [] }));

// withPlaces — slots with more than one place set per instrument
const withPlaces = (
  base: SetlistSlot[],
  places: Record<string, { capacity: number; players: SlotPerson[] }>
): SetlistSlot[] =>
  base.map((slot) => ({ ...slot, ...places[slot.instrument] }));

const performers = MOCK_PERFORMERS;
const p = performers;

const playedSong = (
  id: number,
  position: number,
  title: string,
  artist: string,
  lineup: SlotPerson[]
): SetlistItem => ({
  id,
  position,
  song: { id: String(id), title, artist },
  slots: slots(...lineup),
});

export const MOCK_SESSIONS: SessionDetail[] = [
  {
    id: "welcome-jam",
    title: "Welcome Jam",
    theme: null,
    description: "First jam of the semester. Come meet the club!",
    startsAt: "2026-09-16T19:00:00+02:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "FINISHED",
    setlist: [
      playedSong(101, 1, "Valerie", "Amy Winehouse", [
        p.eva,
        p.tomas,
        p.jakub,
        p.marek,
        p.klara,
      ]),
      playedSong(102, 2, "Superstition", "Stevie Wonder", [
        p.adam,
        p.lucie,
        p.ondrej,
        p.marek,
        p.klara,
      ]),
      playedSong(103, 3, "Hey Jude", "The Beatles", [
        p.lucie,
        p.tomas,
        p.demo,
        p.jakub,
        p.eva,
      ]),
    ],
  },
  {
    id: "indie-classics",
    title: "Indie Classics",
    theme: "2000s indie rock",
    description: null,
    startsAt: "2026-09-30T19:00:00+02:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "FINISHED",
    setlist: [
      playedSong(104, 1, "Mr. Brightside", "The Killers", [
        p.marek,
        p.tomas,
        p.ondrej,
        p.jakub,
        p.eva,
      ]),
      playedSong(105, 2, "Take Me Out", "Franz Ferdinand", [
        p.adam,
        p.lucie,
        p.demo,
        p.jakub,
        p.klara,
      ]),
      playedSong(106, 3, "Seven Nation Army", "The White Stripes", [
        p.klara,
        p.tomas,
        p.ondrej,
        p.marek,
        p.eva,
      ]),
    ],
  },
  {
    id: "90s-rock-jam",
    title: "90s Rock Jam",
    theme: "Grunge and alternative",
    description: null,
    startsAt: "2026-10-14T19:00:00+02:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "FINISHED",
    setlist: [
      playedSong(107, 1, "Smells Like Teen Spirit", "Nirvana", [
        p.adam,
        p.tomas,
        p.ondrej,
        p.jakub,
        p.eva,
      ]),
      playedSong(108, 2, "Zombie", "The Cranberries", [
        p.lucie,
        p.marek,
        p.demo,
        p.jakub,
        p.klara,
      ]),
      playedSong(109, 3, "Black Hole Sun", "Soundgarden", [
        p.adam,
        p.tomas,
        p.ondrej,
        p.marek,
        p.eva,
      ]),
    ],
  },
  {
    id: "halloween-covers",
    title: "Halloween Covers",
    theme: "Spooky classics",
    description: "Cancelled — the room is booked for an exam.",
    startsAt: "2026-10-28T19:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "CANCELLED",
    setlist: [],
  },
  {
    id: "motown-night",
    title: "Motown Night",
    theme: "60s soul",
    description: null,
    startsAt: "2026-11-11T19:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "FINISHED",
    setlist: [
      playedSong(110, 1, "My Girl", "The Temptations", [
        p.eva,
        p.tomas,
        p.demo,
        p.marek,
        p.klara,
      ]),
      playedSong(111, 2, "I Want You Back", "The Jackson 5", [
        p.lucie,
        p.adam,
        p.ondrej,
        p.jakub,
        p.eva,
      ]),
      {
        id: 122,
        position: 3,
        song: { id: "101", title: "Valerie", artist: "Amy Winehouse" },
        slots: slots(p.klara, p.tomas, p.demo, p.marek, p.lucie),
      },
    ],
  },
  {
    id: "beginners-jam",
    title: "Beginners' Jam",
    theme: "First steps on stage",
    description: null,
    startsAt: "2026-11-25T16:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "FINISHED",
    setlist: [
      playedSong(119, 1, "Knockin' on Heaven's Door", "Bob Dylan", [
        p.klara,
        p.ondrej,
        p.eva,
        p.adam,
        p.lucie,
      ]),
    ],
  },
  {
    id: "grunge-revival",
    title: "Grunge Revival",
    theme: null,
    description: null,
    startsAt: "2026-11-25T19:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "FINISHED",
    setlist: [
      playedSong(112, 1, "Plush", "Stone Temple Pilots", [
        p.adam,
        p.tomas,
        p.ondrej,
        p.jakub,
        p.klara,
      ]),
      playedSong(113, 2, "Alive", "Pearl Jam", [
        p.marek,
        p.lucie,
        p.demo,
        p.jakub,
        p.eva,
      ]),
    ],
  },
  {
    id: "britpop-night",
    title: "Britpop Night",
    theme: "90s British guitar pop",
    description:
      "Grab an instrument slot on any song. Arrangements are agreed on Discord.",
    startsAt: "2026-12-02T19:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "SIGNUPS_OPEN",
    setlist: [
      {
        id: 1,
        position: 1,
        song: { id: "1", title: "Wonderwall", artist: "Oasis" },
        slots: withQueues(
          slots(
            performers.lucie,
            performers.tomas,
            performers.demo,
            performers.jakub,
            performers.eva
          ),
          { Microphone: [performers.klara, performers.adam] }
        ),
      },
      {
        id: 2,
        position: 2,
        song: { id: "2", title: "Song 2", artist: "Blur" },
        slots: withQueues(
          slots(
            performers.adam,
            performers.marek,
            performers.ondrej,
            null,
            performers.eva
          ),
          { Guitar: [performers.lucie, performers.demo] }
        ),
      },
      {
        id: 3,
        position: 3,
        song: { id: "3", title: "Common People", artist: "Pulp" },
        slots: withPlaces(
          slots(
            performers.klara,
            null,
            performers.demo,
            performers.jakub,
            null
          ),
          {
            Guitar: {
              capacity: 3,
              players: [performers.tomas, performers.adam],
            },
          }
        ),
      },
      {
        id: 4,
        position: 4,
        song: { id: "4", title: "Bitter Sweet Symphony", artist: "The Verve" },
        slots: withPlaces(slots(null, performers.tomas), {
          Microphone: {
            capacity: 2,
            players: [performers.demo],
          },
        }),
      },
    ],
  },
  {
    id: "punk-night",
    title: "Punk Night",
    theme: "70s and 80s punk",
    description: "Cancelled — not enough drummers this time.",
    startsAt: "2026-12-09T19:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "CANCELLED",
    setlist: [],
  },
  {
    id: "funk-soul-jam",
    title: "Funk & Soul Jam",
    theme: "Grooves from the 70s",
    description: null,
    startsAt: "2026-12-16T19:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "SIGNUPS_OPEN",
    setlist: [
      {
        id: 114,
        position: 1,
        song: { id: "114", title: "September", artist: "Earth, Wind & Fire" },
        slots: slots(p.eva, null, p.ondrej),
      },
      {
        id: 115,
        position: 2,
        song: { id: "115", title: "Get Lucky", artist: "Daft Punk" },
        slots: slots(null, p.tomas),
      },
      {
        id: 116,
        position: 3,
        song: { id: "116", title: "Ain't No Sunshine", artist: "Bill Withers" },
        slots: slots(),
      },
      {
        id: 121,
        position: 4,
        song: { id: "102", title: "Superstition", artist: "Stevie Wonder" },
        slots: slots(p.lucie),
      },
    ],
  },
  {
    id: "acoustic-warm-up",
    title: "Acoustic Warm-up",
    theme: "Unplugged before the main jam",
    description: null,
    startsAt: "2026-12-16T17:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "SIGNUPS_OPEN",
    setlist: [
      {
        id: 120,
        position: 1,
        song: { id: "120", title: "Banana Pancakes", artist: "Jack Johnson" },
        slots: slots(p.lucie),
      },
      {
        id: 121,
        position: 2,
        song: { id: "121", title: "Riptide", artist: "Vance Joy" },
        slots: slots(),
      },
      {
        id: 122,
        position: 3,
        song: { id: "122", title: "Fast Car", artist: "Tracy Chapman" },
        slots: slots(null, p.tomas),
      },
    ],
  },
  {
    id: "late-night-blues",
    title: "Late Night Blues",
    theme: "12-bar blues",
    description: null,
    startsAt: "2026-12-16T21:30:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "SIGNUPS_CLOSED",
    setlist: [],
  },
  {
    id: "unplugged-evening",
    title: "Unplugged Evening",
    theme: "Acoustic only",
    description: null,
    startsAt: "2027-01-13T19:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "SIGNUPS_CLOSED",
    setlist: [
      {
        id: 117,
        position: 1,
        song: { id: "117", title: "Wish You Were Here", artist: "Pink Floyd" },
        slots: slots(p.lucie, p.tomas, p.marek, null, p.klara),
      },
      {
        id: 118,
        position: 2,
        song: { id: "118", title: "Hallelujah", artist: "Jeff Buckley" },
        slots: slots(p.eva, p.adam),
      },
    ],
  },
  {
    id: "movie-soundtracks",
    title: "Movie Soundtracks",
    theme: "Songs from films",
    description: null,
    startsAt: "2027-01-27T19:00:00+01:00",
    venue: VENUE,
    venueShort: VENUE_SHORT,
    status: "DRAFT",
    setlist: [],
  },
];

// getMockSession — mock session by id, throws for unknown ids
export const getMockSession = (id: string): SessionDetail => {
  const session = MOCK_SESSIONS.find((candidate) => candidate.id === id);
  if (!session) {
    throw new Error(`Unknown mock session ${id}`);
  }
  return session;
};

export const MOCK_NEXT_SESSION = toUpcomingSession(
  getMockSession("britpop-night")
);

export const MOCK_PAST_SESSIONS = [
  "grunge-revival",
  "motown-night",
  "90s-rock-jam",
].map((id) => toPastSession(getMockSession(id)));
