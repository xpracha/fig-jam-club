// Mocked song catalogue until the songs backend exists. Server actions change
// it in memory, so votes and removals last until the dev server restarts.
// Ids of songs on a setlist match the song ids in sessions/mock.ts.
import { MOCK_CURRENT_USER_ID } from "@/modules/sessions/mock";
import type { CurrentUser } from "@/modules/users/types";

import type { AgendaSong, SongPerson } from "./types";

const people = {
  demo: { id: MOCK_CURRENT_USER_ID, name: "Demo", surname: "Demovič" },
  lucie: { id: "user-lucie", name: "Lucie", surname: "Pokorná" },
  tomas: { id: "user-tomas", name: "Tomáš", surname: "Kovář" },
  jakub: { id: "user-jakub", name: "Jakub", surname: "Veselý" },
  eva: { id: "user-eva", name: "Eva", surname: "Malá" },
  adam: { id: "user-adam", name: "Adam", surname: "Říha" },
  marek: { id: "user-marek", name: "Marek", surname: "Svoboda" },
  ondrej: { id: "user-ondrej", name: "Ondřej", surname: "Hájek" },
  klara: { id: "user-klara", name: "Klára", surname: "Novotná" },
} satisfies Record<string, SongPerson>;

// mockSongPerson — the user as a suggestion's author. Until auth exists the
// current user has no surname, so it is taken from the people above.
export const mockSongPerson = ({ id, name }: CurrentUser): SongPerson =>
  Object.values(people).find((person) => person.id === id) ?? {
    id,
    name,
    surname: "",
  };

/** `count` voter ids; the signed-in mock user is one of them when `viewer`. */
const voters = (count: number, { viewer = false } = {}): string[] => {
  const others = Array.from(
    { length: viewer ? count - 1 : count },
    (_voter, index) => `voter-${index + 1}`
  );
  return viewer ? [MOCK_CURRENT_USER_ID, ...others] : others;
};

interface SongInput {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre: string;
  by?: SongPerson;
  at: string;
  votes?: string[];
  manual?: { link: string | null };
}

// A suggestion starts with its author's upvote (SONG-1).
const withAuthorVote = (votes: string[], by: SongPerson | undefined) =>
  by && !votes.includes(by.id) ? [by.id, ...votes] : votes;

const song = ({
  id,
  title,
  artist,
  album,
  genre,
  by,
  at,
  votes = [],
  manual,
}: SongInput): AgendaSong => ({
  id,
  title,
  artist,
  album: album ?? null,
  genre,
  coverUrl: null,
  deezerId: manual ? null : 3_000_000 + Number(id),
  link: manual?.link ?? null,
  suggestedBy: by ?? null,
  suggestedAt: at,
  voterIds: withAuthorVote(votes, by),
});

const p = people;

export const MOCK_SONGS: AgendaSong[] = [
  // Suggestions
  song({
    id: "201",
    title: "Dreams",
    artist: "Fleetwood Mac",
    album: "Rumours",
    genre: "Rock",
    by: p.tomas,
    at: "2026-10-18T18:12:00+02:00",
    votes: voters(12),
  }),
  song({
    id: "209",
    title: "Paranoid Android",
    artist: "Radiohead",
    album: "OK Computer",
    genre: "Alternative",
    by: p.demo,
    at: "2026-11-20T18:30:00+01:00",
    votes: voters(5),
  }),
  song({
    id: "202",
    title: "Rolling in the Deep",
    artist: "Adele",
    album: "21",
    genre: "Pop",
    by: p.eva,
    at: "2026-10-22T20:40:00+02:00",
    votes: voters(11, { viewer: true }),
  }),
  song({
    id: "203",
    title: "Creep",
    artist: "Radiohead",
    album: "Pablo Honey",
    genre: "Alternative",
    by: p.jakub,
    at: "2026-10-12T09:05:00+02:00",
    votes: voters(9),
  }),
  song({
    id: "204",
    title: "Jam Blues in F (club original)",
    artist: "FI-g house band",
    genre: "Blues",
    by: p.marek,
    at: "2026-11-05T21:30:00+01:00",
    votes: voters(5),
    manual: { link: "https://example.com/jam-blues-in-f" },
  }),
  song({
    id: "205",
    title: "Take On Me",
    artist: "a-ha",
    album: "Hunting High and Low",
    genre: "Pop",
    by: p.demo,
    at: "2026-11-28T10:15:00+01:00",
  }),
  song({
    id: "206",
    title: "Feeling Good",
    artist: "Nina Simone",
    album: "I Put a Spell on You",
    genre: "Soul",
    by: p.ondrej,
    at: "2026-11-02T17:45:00+01:00",
    votes: voters(6, { viewer: true }),
  }),
  song({
    id: "207",
    title: "Mr. Blue Sky",
    artist: "Electric Light Orchestra",
    album: "Out of the Blue",
    genre: "Rock",
    by: p.klara,
    at: "2026-11-14T12:00:00+01:00",
    votes: voters(4),
  }),
  song({
    id: "208",
    title: "Use Somebody",
    artist: "Kings of Leon",
    album: "Only by the Night",
    genre: "Rock",
    by: p.adam,
    at: "2026-11-20T19:20:00+01:00",
    votes: voters(3),
  }),

  // On an upcoming setlist
  song({
    id: "102",
    title: "Superstition",
    artist: "Stevie Wonder",
    album: "Talking Book",
    genre: "Funk",
    by: p.lucie,
    at: "2026-08-20T14:00:00+02:00",
    votes: voters(14, { viewer: true }),
  }),
  song({
    id: "1",
    title: "Wonderwall",
    artist: "Oasis",
    album: "(What's the Story) Morning Glory?",
    genre: "Rock",
    by: p.lucie,
    at: "2026-10-01T10:00:00+02:00",
    votes: voters(10),
  }),
  song({
    id: "2",
    title: "Song 2",
    artist: "Blur",
    album: "Blur",
    genre: "Rock",
    at: "2026-11-15T10:00:00+01:00",
  }),
  song({
    id: "3",
    title: "Common People",
    artist: "Pulp",
    album: "Different Class",
    genre: "Rock",
    by: p.klara,
    at: "2026-10-03T16:30:00+02:00",
    votes: voters(8, { viewer: true }),
  }),
  song({
    id: "4",
    title: "Bitter Sweet Symphony",
    artist: "The Verve",
    album: "Urban Hymns",
    genre: "Rock",
    at: "2026-11-15T10:00:00+01:00",
  }),
  song({
    id: "114",
    title: "September",
    artist: "Earth, Wind & Fire",
    genre: "Funk",
    by: p.eva,
    at: "2026-10-25T11:00:00+02:00",
    votes: voters(7),
  }),
  song({
    id: "115",
    title: "Get Lucky",
    artist: "Daft Punk",
    album: "Random Access Memories",
    genre: "Funk",
    at: "2026-11-20T10:00:00+01:00",
  }),
  song({
    id: "116",
    title: "Ain't No Sunshine",
    artist: "Bill Withers",
    album: "Just As I Am",
    genre: "Soul",
    by: p.ondrej,
    at: "2026-10-30T18:00:00+01:00",
    votes: voters(5),
  }),
  song({
    id: "117",
    title: "Wish You Were Here",
    artist: "Pink Floyd",
    album: "Wish You Were Here",
    genre: "Rock",
    by: p.klara,
    at: "2026-11-02T13:10:00+01:00",
    votes: voters(7),
  }),
  song({
    id: "118",
    title: "Hallelujah",
    artist: "Jeff Buckley",
    album: "Grace",
    genre: "Alternative",
    at: "2026-11-22T10:00:00+01:00",
  }),
  song({
    id: "120",
    title: "Banana Pancakes",
    artist: "Jack Johnson",
    album: "In Between Dreams",
    genre: "Pop",
    at: "2026-11-22T10:00:00+01:00",
  }),
  // Demo user's suggestions on a setlist: blocked as "onSetlist" whatever the votes.
  song({
    id: "121",
    title: "Riptide",
    artist: "Vance Joy",
    album: "Dream Your Life Away",
    genre: "Indie",
    by: p.demo,
    at: "2026-11-18T20:00:00+01:00",
  }),
  song({
    id: "122",
    title: "Fast Car",
    artist: "Tracy Chapman",
    album: "Tracy Chapman",
    genre: "Rock",
    by: p.demo,
    at: "2026-11-12T19:00:00+01:00",
    votes: voters(4),
  }),

  // Played at finished sessions
  song({
    id: "101",
    title: "Valerie",
    artist: "Amy Winehouse",
    album: "Back to Black",
    genre: "Soul",
    by: p.eva,
    at: "2026-08-10T10:00:00+02:00",
    votes: voters(12, { viewer: true }),
  }),
  song({
    id: "103",
    title: "Hey Jude",
    artist: "The Beatles",
    genre: "Rock",
    by: p.tomas,
    at: "2026-08-12T10:00:00+02:00",
    votes: voters(8),
  }),
  song({
    id: "104",
    title: "Mr. Brightside",
    artist: "The Killers",
    album: "Hot Fuss",
    genre: "Indie",
    by: p.marek,
    at: "2026-09-02T10:00:00+02:00",
    votes: voters(15, { viewer: true }),
  }),
  song({
    id: "105",
    title: "Take Me Out",
    artist: "Franz Ferdinand",
    album: "Franz Ferdinand",
    genre: "Indie",
    by: p.adam,
    at: "2026-09-04T10:00:00+02:00",
    votes: voters(11),
  }),
  song({
    id: "106",
    title: "Seven Nation Army",
    artist: "The White Stripes",
    album: "Elephant",
    genre: "Rock",
    by: p.klara,
    at: "2026-09-05T10:00:00+02:00",
    votes: voters(10),
  }),
  song({
    id: "107",
    title: "Smells Like Teen Spirit",
    artist: "Nirvana",
    album: "Nevermind",
    genre: "Grunge",
    by: p.adam,
    at: "2026-09-18T10:00:00+02:00",
    votes: voters(16),
  }),
  song({
    id: "108",
    title: "Zombie",
    artist: "The Cranberries",
    album: "No Need to Argue",
    genre: "Rock",
    by: p.lucie,
    at: "2026-09-20T10:00:00+02:00",
    votes: voters(13, { viewer: true }),
  }),
  song({
    id: "109",
    title: "Black Hole Sun",
    artist: "Soundgarden",
    album: "Superunknown",
    genre: "Grunge",
    by: p.ondrej,
    at: "2026-09-21T10:00:00+02:00",
    votes: voters(9),
  }),
  song({
    id: "110",
    title: "My Girl",
    artist: "The Temptations",
    genre: "Soul",
    at: "2026-10-20T10:00:00+02:00",
  }),
  song({
    id: "111",
    title: "I Want You Back",
    artist: "The Jackson 5",
    genre: "Soul",
    by: p.eva,
    at: "2026-10-18T10:00:00+02:00",
    votes: voters(6),
  }),
  song({
    id: "112",
    title: "Plush",
    artist: "Stone Temple Pilots",
    album: "Core",
    genre: "Grunge",
    by: p.jakub,
    at: "2026-10-30T10:00:00+01:00",
    votes: voters(7),
  }),
  song({
    id: "113",
    title: "Alive",
    artist: "Pearl Jam",
    album: "Ten",
    genre: "Grunge",
    by: p.marek,
    at: "2026-10-31T10:00:00+01:00",
    votes: voters(8),
  }),
  song({
    id: "119",
    title: "Knockin' on Heaven's Door",
    artist: "Bob Dylan",
    genre: "Rock",
    by: p.klara,
    at: "2026-11-10T10:00:00+01:00",
    votes: voters(4),
  }),
];
