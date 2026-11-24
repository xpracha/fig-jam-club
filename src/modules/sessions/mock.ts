// Mocked data for the landing page until the sessions backend exists.
import type { PastSession, UpcomingSession } from "./types";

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
