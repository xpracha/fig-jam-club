// Mocked data for /my-jams until sign-ups have a backend.
import type { MyJam } from "./types";

export const MOCK_MY_JAMS: MyJam[] = [
  {
    id: "britpop-night",
    title: "Britpop Night",
    startsAt: "2026-10-28T19:00:00+01:00",
    venue: "FI MUNI, Room A217",
    venueShort: "A217",
    status: "SIGNUPS_OPEN",
    signups: [
      {
        id: "s1",
        songTitle: "Wonderwall",
        artist: "Oasis",
        instrument: "Bass",
        status: "playing",
      },
      {
        id: "s2",
        songTitle: "Common People",
        artist: "Pulp",
        instrument: "Bass",
        status: "playing",
      },
    ],
  },
  {
    id: "funk-soul-jam",
    title: "Funk & Soul Jam",
    startsAt: "2026-11-11T19:00:00+01:00",
    venue: "FI MUNI, Room A217",
    venueShort: "A217",
    status: "SIGNUPS_OPEN",
    signups: [
      {
        id: "s3",
        songTitle: "Superstition",
        artist: "Stevie Wonder",
        instrument: "Keys",
        status: "playing",
      },
      {
        id: "s4",
        songTitle: "September",
        artist: "Earth, Wind & Fire",
        instrument: "Drums",
        status: "substitute",
        queuePosition: 2,
      },
    ],
  },
];
