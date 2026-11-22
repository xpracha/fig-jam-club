import type { Instrument, JamSessionDetail, Performer, Slot } from "./types";

export const MOCK_CURRENT_USER_ID = "user-demo";

const performers = {
  demo: { id: MOCK_CURRENT_USER_ID, name: "Demo Member" },
  lucie: { id: "user-lucie", name: "Lucie Pokorná" },
  tomas: { id: "user-tomas", name: "Tomáš Kovář" },
  jakub: { id: "user-jakub", name: "Jakub Veselý" },
  eva: { id: "user-eva", name: "Eva Malá" },
  adam: { id: "user-adam", name: "Adam Říha" },
  marek: { id: "user-marek", name: "Marek Svoboda" },
  ondrej: { id: "user-ondrej", name: "Ondřej Hájek" },
  klara: { id: "user-klara", name: "Klára Novotná" },
} satisfies Record<string, Performer>;

const instruments = [
  { id: 1, name: "Microphone" },
  { id: 2, name: "Guitar" },
  { id: 3, name: "Bass" },
  { id: 4, name: "Drums" },
  { id: 5, name: "Keys" },
] satisfies Instrument[];

const slots = (
  setlistItemId: number,
  ...assigned: (Performer | null)[]
): Slot[] =>
  instruments.map((instrument, index) => ({
    setlistItemId,
    instrument,
    performer: assigned[index] ?? null,
  }));

export const mockJamSessions: JamSessionDetail[] = [
  {
    id: 1,
    title: "Britpop Night",
    theme: "90s British guitar pop",
    description:
      "Grab an instrument slot on any song — each slot holds one musician. Arrangements are agreed on Discord.",
    startsAt: new Date("2026-12-09T18:00:00Z"),
    venue: "FI MUNI, Room A217",
    status: "SIGNUPS_OPEN",
    setlist: [
      {
        id: 1,
        position: 1,
        song: { id: 1, title: "Wonderwall", artist: "Oasis" },
        slots: slots(
          1,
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
        song: { id: 2, title: "Song 2", artist: "Blur" },
        slots: slots(
          2,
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
        song: { id: 3, title: "Common People", artist: "Pulp" },
        slots: slots(
          3,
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
        song: { id: 4, title: "Bitter Sweet Symphony", artist: "The Verve" },
        slots: slots(4, null, performers.tomas),
      },
    ],
  },
];
