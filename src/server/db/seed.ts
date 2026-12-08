// The development and test data: the whole club in one place.
// `npm run db:seed` (run-seed.ts) loads it into local.db; tests load it into an
// in-memory database (test-db.ts). Each edge case is described where it is set up.
//
// Dates are relative to `now`, so there are always past and upcoming sessions:
// sessions are on Wednesdays counted from today (see `wednesday`), and people,
// songs and votes are dated "N days ago".
import type { LibSQLDatabase } from "drizzle-orm/libsql";

import { toZonedIsoDate } from "@/lib/calendar";
import { CLUB_TIME_ZONE } from "@/modules/sessions/format";
import type { SessionState } from "@/modules/sessions/types";
import type { AccountStatus, AssignableRole } from "@/modules/users/types";

import * as schema from "./schema";

type Db = LibSQLDatabase<typeof schema>;

// ─── Instruments ────────────────────────────────────────────────────────────

/** Instrument categories the app knows (INST-1). */
export const SEED_INSTRUMENTS = [
  { id: "vocals", name: "Vocals", active: true },
  { id: "guitar", name: "Guitar", active: true },
  { id: "bass", name: "Bass", active: true },
  { id: "drums", name: "Drums", active: true },
  { id: "keys", name: "Keys", active: true },
  // Offered only now and then, as an extra slot on one song.
  { id: "sax", name: "Saxophone", active: true },
  // Hidden (INST-2), but still on a past setlist.
  { id: "violin", name: "Violin", active: false },
  // Active, never used: 0 slots. The accent tests case-insensitive names.
  { id: "cajon", name: "Cajón", active: true },
  // Hidden and never used.
  { id: "ukulele", name: "Ukulele", active: false },
];

/**
 * The club's inventory (INST-3): what it owns and how many. Members bring the
 * saxophone and the violin themselves; the club still owns an old violin
 * whose category is hidden, which the inventory doesn't care about.
 */
export const SEED_CLUB_INSTRUMENTS = [
  { categoryId: "vocals", quantity: 3 },
  { categoryId: "guitar", quantity: 2 },
  { categoryId: "bass", quantity: 1 },
  { categoryId: "drums", quantity: 1 },
  { categoryId: "keys", quantity: 1 },
  { categoryId: "cajon", quantity: 1 },
  { categoryId: "violin", quantity: 1 },
];

/** Slots each setlist song gets unless it says otherwise (as with JAM-10). */
const DEFAULT_INSTRUMENTS = ["vocals", "guitar", "bass", "drums", "keys"];

// ─── People ─────────────────────────────────────────────────────────────────

interface SeedUser {
  id: string;
  name: string;
  surname: string;
  email: string;
  /** Default "member". */
  role?: AssignableRole;
  /** Default "APPROVED". */
  status?: AccountStatus;
  instruments?: string[];
  /** Registered this many days ago. */
  joined: number;
  /** Agreed to be photographed at jams (NFR-5). Default true. */
  photoConsent?: boolean;
}

/** The user the app acts as until login works (users/server.ts). */
export const SEED_VIEWER_ID = "mock";

export const SEED_USERS: SeedUser[] = [
  // The viewer: an admin who plays guitar and bass. Their own suggestions,
  // votes, slots, a substitute place and a listener waitlist place are below.
  {
    id: SEED_VIEWER_ID,
    name: "Demo",
    surname: "Demovič",
    email: "demo@example.com",
    role: "admin",
    instruments: ["guitar", "bass"],
    joined: 100,
  },
  {
    id: "user-ninka",
    name: "Ninka",
    surname: "Pracharová",
    email: "ninka@example.com",
    role: "admin",
    instruments: ["vocals"],
    joined: 100,
  },
  // Two session managers; Tomáš runs most sessions.
  {
    id: "user-tomas",
    name: "Tomáš",
    surname: "Kovář",
    email: "tomas.k@mail.muni.cz",
    role: "manager",
    instruments: ["drums"],
    joined: 99,
  },
  {
    id: "user-hana",
    name: "Hana",
    surname: "Šimková",
    email: "hana.s@mail.muni.cz",
    role: "manager",
    instruments: ["keys", "vocals"],
    joined: 98,
  },
  {
    id: "user-lucie",
    name: "Lucie",
    surname: "Pokorná",
    email: "lucie.p@mail.muni.cz",
    instruments: ["keys", "vocals"],
    joined: 96,
  },
  // Not a MUNI address: anyone can register with email and password (AUTH-2).
  {
    id: "user-jakub",
    name: "Jakub",
    surname: "Veselý",
    email: "jakub.v@gmail.com",
    instruments: ["bass"],
    joined: 95,
  },
  {
    id: "user-eva",
    name: "Eva",
    surname: "Malá",
    email: "eva.m@mail.muni.cz",
    instruments: ["vocals"],
    joined: 94,
  },
  {
    id: "user-adam",
    name: "Adam",
    surname: "Říha",
    email: "adam.r@mail.muni.cz",
    instruments: ["guitar"],
    joined: 92,
  },
  {
    id: "user-marek",
    name: "Marek",
    surname: "Svoboda",
    email: "marek.s@gmail.com",
    instruments: ["drums"],
    joined: 91,
  },
  {
    id: "user-ondrej",
    name: "Ondřej",
    surname: "Hájek",
    email: "ondrej.h@mail.muni.cz",
    instruments: ["sax", "keys"],
    joined: 88,
  },
  {
    id: "user-klara",
    name: "Klára",
    surname: "Novotná",
    email: "klara.n@mail.muni.cz",
    instruments: ["bass", "vocals"],
    joined: 85,
  },
  // Suggested a song long ago that others voted for, and plays nothing since.
  {
    id: "user-robert",
    name: "Robert",
    surname: "Kříž",
    email: "robert.k@mail.muni.cz",
    instruments: ["guitar"],
    joined: 84,
  },
  // Plays everything, so she turns up in many slots and queues.
  {
    id: "user-sofia",
    name: "Sofia",
    surname: "Martínez",
    email: "sofia.martinez@outlook.com",
    instruments: ["vocals", "guitar", "bass", "drums", "keys"],
    joined: 60,
  },
  // Played violin before it was removed; no photos, please.
  {
    id: "user-zuzana",
    name: "Zuzana",
    surname: "Horváthová",
    email: "zuzana.h@mail.muni.cz",
    joined: 45,
    photoConsent: false,
  },
  // Plays nothing: only comes to listen.
  {
    id: "user-matej",
    name: "Matej",
    surname: "Kováč",
    email: "matej.k@mail.muni.cz",
    joined: 40,
    photoConsent: false,
  },
  // A long name and a UČO email, for layouts.
  {
    id: "user-maximilian",
    name: "Maximilián Alexandr",
    surname: "Procházka-Wünsche",
    email: "482913@mail.muni.cz",
    instruments: ["guitar"],
    joined: 25,
  },
  // Waiting for approval (AUTH-4): one with no instruments, one who already
  // picked some while waiting.
  {
    id: "user-petra",
    name: "Petra",
    surname: "Dvořáková",
    email: "petra.d@mail.muni.cz",
    status: "PENDING",
    joined: 6,
  },
  {
    id: "user-filip",
    name: "Filip",
    surname: "Novák",
    email: "filip.novak@gmail.com",
    status: "PENDING",
    joined: 5,
  },
  {
    id: "user-lea",
    name: "Lea",
    surname: "Černá",
    email: "lea.c@mail.muni.cz",
    status: "PENDING",
    instruments: ["vocals", "keys"],
    joined: 1,
  },
];

// ─── Songs ──────────────────────────────────────────────────────────────────

interface SeedSong {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  /** Its Deezer id; left out for a song added by hand (SONG-2). */
  externalId?: string;
  /** Only for songs added by hand. */
  link?: string;
  /**
   * The suggestion's author. Null with votes: the author deleted their
   * account. Null without votes: a manager put the song straight on a
   * setlist, so it has no suggestion.
   */
  by: string | null;
  /** Suggested this many days ago. */
  daysAgo: number;
  /** Upvotes besides the author's own one (SONG-1 starts with it). */
  votes?: string[];
  /** The author took their own upvote back (SONG-4). */
  authorUnvoted?: boolean;
}

// Everyone approved who can vote, for the song everyone wants.
const EVERYONE = [
  SEED_VIEWER_ID,
  "user-ninka",
  "user-tomas",
  "user-hana",
  "user-lucie",
  "user-jakub",
  "user-eva",
  "user-adam",
  "user-marek",
  "user-klara",
  "user-sofia",
  "user-zuzana",
  "user-matej",
  "user-maximilian",
];

// Real Deezer ids, mostly of the version on the album given here; songs also
// in the fake music catalog (songs/catalog/fake.ts) must have the same id there.
export const SEED_SONGS: SeedSong[] = [
  // ── Suggestions, not on any setlist ──

  // The viewer's own song with only their own vote: they may delete it.
  // Added by hand with a link; diacritics for search ("kolibka").
  {
    id: "song-kolibka",
    title: "Kolíbka",
    artist: "Tomáš Klus",
    genre: "Folk",
    link: "https://www.youtube.com/results?search_query=Tomas+Klus+Kolibka",
    by: SEED_VIEWER_ID,
    daysAgo: 3,
  },
  // The viewer's own song that others voted for: a member couldn't delete it.
  {
    id: "song-dreams",
    title: "Dreams",
    artist: "Fleetwood Mac",
    album: "Rumours",
    genre: "Rock",
    externalId: "63480987",
    by: SEED_VIEWER_ID,
    daysAgo: 40,
    votes: ["user-lucie", "user-jakub", "user-eva"],
  },
  // Lucie's two songs: one only she voted for, one the viewer voted for too.
  {
    id: "song-take-on-me",
    title: "Take On Me",
    artist: "a-ha",
    album: "Hunting High and Low",
    genre: "Pop",
    externalId: "664107",
    by: "user-lucie",
    daysAgo: 25,
  },
  {
    id: "song-creep",
    title: "Creep",
    artist: "Radiohead",
    album: "Pablo Honey",
    genre: "Alternative",
    externalId: "138547415",
    by: "user-lucie",
    daysAgo: 50,
    votes: [
      SEED_VIEWER_ID,
      "user-adam",
      "user-marek",
      "user-klara",
      "user-sofia",
    ],
  },
  // 0 votes: the author took back her own upvote. She may still delete it.
  {
    id: "song-feeling-good",
    title: "Feeling Good",
    artist: "Nina Simone",
    album: "I Put a Spell on You",
    genre: "Jazz",
    externalId: "593690942",
    by: "user-eva",
    daysAgo: 30,
    authorUnvoted: true,
  },
  // The author took back her vote but someone else voted: she can't delete it.
  {
    id: "song-mr-blue-sky",
    title: "Mr. Blue Sky",
    artist: "Electric Light Orchestra",
    album: "Out of the Blue",
    genre: "Rock",
    externalId: "112662184",
    by: "user-eva",
    daysAgo: 35,
    authorUnvoted: true,
    votes: ["user-ondrej"],
  },
  // The author deleted their account: no author, the votes stay.
  {
    id: "song-rolling-in-the-deep",
    title: "Rolling in the Deep",
    artist: "Adele",
    album: "21",
    genre: "Pop",
    externalId: "8086126",
    by: null,
    daysAgo: 70,
    votes: [
      "user-ninka",
      "user-hana",
      "user-lucie",
      "user-eva",
      "user-klara",
      "user-sofia",
    ],
  },
  // Robert's only suggestion.
  {
    id: "song-use-somebody",
    title: "Use Somebody",
    artist: "Kings of Leon",
    album: "Only by the Night",
    genre: "Rock",
    externalId: "15531171",
    by: "user-robert",
    daysAgo: 75,
    votes: ["user-adam", "user-maximilian"],
  },
  // A very long title, for layouts.
  {
    id: "song-anything-for-love",
    title: "I'd Do Anything for Love (But I Won't Do That)",
    artist: "Meat Loaf",
    album: "Bat Out of Hell II: Back into Hell",
    genre: "Rock",
    externalId: "3166759",
    by: "user-maximilian",
    daysAgo: 10,
  },
  // Same title as Jeff Buckley's "Hallelujah" (played): not a duplicate (SONG-3).
  {
    id: "song-hallelujah-cohen",
    title: "Hallelujah",
    artist: "Leonard Cohen",
    album: "Various Positions",
    genre: "Folk",
    externalId: "80869644",
    by: "user-ninka",
    daysAgo: 15,
    votes: ["user-hana"],
  },
  // The most-voted song: everyone voted, the viewer included.
  {
    id: "song-holubi-dum",
    title: "Holubí dům",
    artist: "Jiří Schelinger",
    album: "Jiří Schelinger",
    genre: "Pop",
    externalId: "501453122",
    by: "user-ondrej",
    daysAgo: 55,
    votes: EVERYONE,
  },
  // A tie: both have 4 votes, so they sort by title.
  {
    id: "song-take-me-out",
    title: "Take Me Out",
    artist: "Franz Ferdinand",
    album: "Franz Ferdinand",
    genre: "Indie",
    externalId: "4315684",
    by: "user-klara",
    daysAgo: 42,
    votes: ["user-adam", "user-sofia", "user-maximilian"],
  },
  {
    id: "song-seven-nation-army",
    title: "Seven Nation Army",
    artist: "The White Stripes",
    album: "Elephant",
    genre: "Rock",
    externalId: "1092293262",
    by: "user-adam",
    daysAgo: 45,
    votes: ["user-marek", "user-jakub", "user-tomas"],
  },
  // The newest suggestion, from today.
  {
    id: "song-espresso",
    title: "Espresso",
    artist: "Sabrina Carpenter",
    album: "Short n' Sweet",
    genre: "Pop",
    externalId: "2954912571",
    by: "user-sofia",
    daysAgo: 0,
  },
  {
    id: "song-bratricku",
    title: "Bratříčku, zavírej vrátka",
    artist: "Karel Kryl",
    album: "Bratříčku, zavírej vrátka",
    genre: "Folk",
    externalId: "496381772",
    by: "user-zuzana",
    daysAgo: 20,
    votes: ["user-ninka", "user-ondrej"],
  },
  // Were on the setlist of the cancelled Halloween Covers, which no longer has
  // one: plain suggestions, not "on setlist".
  {
    id: "song-thriller",
    title: "Thriller",
    artist: "Michael Jackson",
    album: "Thriller",
    genre: "Pop",
    externalId: "555639",
    by: "user-hana",
    daysAgo: 60,
    votes: ["user-eva", "user-lucie"],
  },
  // Kept only as the club's copy (NFR-2): its suggestion was deleted and it is
  // on no setlist, so the agenda doesn't show it. Suggesting it again reuses it.
  {
    id: "song-somebodys-watching-me",
    title: "Somebody's Watching Me",
    artist: "Rockwell",
    album: "Somebody's Watching Me",
    genre: "Pop",
    externalId: "1484703292",
    by: null,
    daysAgo: 50,
  },

  // ── On an upcoming setlist ("on setlist", can't be deleted) ──

  {
    id: "song-superstition",
    title: "Superstition",
    artist: "Stevie Wonder",
    album: "Talking Book",
    genre: "Funk",
    externalId: "2505668",
    by: "user-lucie",
    daysAgo: 65,
    votes: [
      SEED_VIEWER_ID,
      "user-eva",
      "user-adam",
      "user-jakub",
      "user-marek",
      "user-hana",
      "user-ondrej",
    ],
  },
  {
    id: "song-september",
    title: "September",
    artist: "Earth, Wind & Fire",
    album: "The Best of Earth, Wind & Fire, Vol. 1",
    genre: "Funk",
    externalId: "650364542",
    by: "user-eva",
    daysAgo: 58,
    votes: ["user-klara", "user-tomas"],
  },
  // A manager put it straight on the setlist: no author, no votes.
  {
    id: "song-get-lucky",
    title: "Get Lucky",
    artist: "Daft Punk",
    album: "Random Access Memories",
    genre: "Funk",
    externalId: "67238735",
    by: null,
    daysAgo: 14,
  },
  {
    id: "song-aint-no-sunshine",
    title: "Ain't No Sunshine",
    artist: "Bill Withers",
    album: "Just As I Am",
    genre: "Soul",
    externalId: "2312047",
    by: "user-hana",
    daysAgo: 33,
    votes: ["user-ninka"],
  },
  // Played twice already and on the next setlist again: stays a suggestion.
  {
    id: "song-valerie",
    title: "Valerie",
    artist: "Amy Winehouse",
    album: "Back to Black",
    genre: "Soul",
    externalId: "71238373",
    by: "user-eva",
    daysAgo: 90,
    votes: ["user-lucie", "user-klara", "user-ninka", "user-sofia"],
  },
  {
    id: "song-banana-pancakes",
    title: "Banana Pancakes",
    artist: "Jack Johnson",
    album: "In Between Dreams",
    genre: "Folk",
    externalId: "2320088",
    by: "user-sofia",
    daysAgo: 28,
    votes: ["user-klara"],
  },
  {
    id: "song-riptide",
    title: "Riptide",
    artist: "Vance Joy",
    album: "Dream Your Life Away",
    genre: "Folk",
    externalId: "83841464",
    by: "user-klara",
    daysAgo: 27,
    votes: ["user-sofia", "user-lucie", "user-matej"],
  },
  {
    id: "song-thrill-is-gone",
    title: "The Thrill Is Gone",
    artist: "B.B. King",
    album: "Completely Well",
    genre: "Blues",
    externalId: "538698692",
    by: "user-tomas",
    daysAgo: 22,
    votes: ["user-hana", SEED_VIEWER_ID],
  },
  // Added by hand, without a link or genre.
  {
    id: "song-jam-blues",
    title: "Jam Blues in F (club original)",
    artist: "FI-g House Band",
    by: "user-tomas",
    daysAgo: 21,
  },
  {
    id: "song-wonderwall",
    title: "Wonderwall",
    artist: "Oasis",
    album: "(What's the Story) Morning Glory?",
    genre: "Rock",
    externalId: "84572613",
    by: "user-adam",
    daysAgo: 18,
    votes: [SEED_VIEWER_ID, "user-jakub"],
  },
  {
    id: "song-song-2",
    title: "Song 2",
    artist: "Blur",
    album: "Blur",
    genre: "Rock",
    externalId: "3102130",
    by: "user-marek",
    daysAgo: 17,
  },
  {
    id: "song-common-people",
    title: "Common People",
    artist: "Pulp",
    album: "Different Class",
    genre: "Indie",
    externalId: "910074",
    by: "user-lucie",
    daysAgo: 16,
    votes: ["user-eva", "user-hana", "user-sofia"],
  },
  {
    id: "song-bitter-sweet-symphony",
    title: "Bitter Sweet Symphony",
    artist: "The Verve",
    album: "Urban Hymns",
    genre: "Indie",
    externalId: "398570642",
    by: null,
    daysAgo: 16,
  },

  // ── Only on a draft setlist: blocked for everyone, linked only for managers ──

  {
    id: "song-eye-of-the-tiger",
    title: "Eye of the Tiger",
    artist: "Survivor",
    album: "Eye of the Tiger",
    genre: "Rock",
    externalId: "963098",
    by: "user-marek",
    daysAgo: 12,
    votes: ["user-tomas"],
  },
  {
    id: "song-bohemian-rhapsody",
    title: "Bohemian Rhapsody",
    artist: "Queen",
    album: "A Night at the Opera",
    genre: "Rock",
    externalId: "4091937401",
    by: "user-hana",
    daysAgo: 11,
    votes: [
      "user-ninka",
      "user-lucie",
      "user-eva",
      "user-sofia",
      "user-maximilian",
    ],
  },

  // ── Played at finished sessions ("Played" tab) ──

  {
    id: "song-hey-jude",
    title: "Hey Jude",
    artist: "The Beatles",
    album: "Hey Jude",
    genre: "Rock",
    externalId: "116348108",
    by: "user-ninka",
    daysAgo: 95,
    votes: [
      SEED_VIEWER_ID,
      "user-tomas",
      "user-hana",
      "user-lucie",
      "user-eva",
      "user-adam",
      "user-jakub",
      "user-marek",
    ],
  },
  {
    id: "song-hallelujah-buckley",
    title: "Hallelujah",
    artist: "Jeff Buckley",
    album: "Grace",
    genre: "Alternative",
    externalId: "108733464",
    by: "user-eva",
    daysAgo: 90,
    votes: ["user-lucie"],
  },
  {
    id: "song-mr-brightside",
    title: "Mr. Brightside",
    artist: "The Killers",
    album: "Hot Fuss",
    genre: "Indie",
    externalId: "2947340",
    by: "user-adam",
    daysAgo: 88,
    votes: ["user-eva", "user-jakub"],
  },
  {
    id: "song-do-i-wanna-know",
    title: "Do I Wanna Know?",
    artist: "Arctic Monkeys",
    album: "AM",
    genre: "Indie",
    externalId: "70322130",
    by: "user-marek",
    daysAgo: 87,
    votes: ["user-klara"],
  },
  {
    id: "song-last-nite",
    title: "Last Nite",
    artist: "The Strokes",
    album: "Is This It",
    genre: "Indie",
    externalId: "958109",
    by: "user-jakub",
    daysAgo: 86,
  },
  {
    id: "song-my-girl",
    title: "My Girl",
    artist: "The Temptations",
    album: "The Temptations Sing Smokey",
    genre: "Soul",
    externalId: "538643262",
    by: "user-eva",
    daysAgo: 80,
    votes: ["user-lucie", "user-hana"],
  },
  {
    id: "song-i-want-you-back",
    title: "I Want You Back",
    artist: "The Jackson 5",
    album: "Diana Ross Presents the Jackson 5",
    genre: "Soul",
    externalId: "3578281",
    by: "user-lucie",
    daysAgo: 78,
    votes: ["user-eva"],
  },
  // Played without ever being suggested: no author, 0 votes.
  {
    id: "song-knockin",
    title: "Knockin' on Heaven's Door",
    artist: "Bob Dylan",
    album: "Pat Garrett & Billy the Kid",
    genre: "Folk",
    externalId: "71154320",
    by: null,
    daysAgo: 25,
  },
  {
    id: "song-smells-like-teen-spirit",
    title: "Smells Like Teen Spirit",
    artist: "Nirvana",
    album: "Nevermind",
    genre: "Grunge",
    externalId: "13791930",
    by: "user-klara",
    daysAgo: 40,
    votes: ["user-adam", "user-jakub", "user-marek"],
  },
  {
    id: "song-black-hole-sun",
    title: "Black Hole Sun",
    artist: "Soundgarden",
    album: "Superunknown",
    genre: "Grunge",
    externalId: "78631539",
    by: "user-tomas",
    daysAgo: 39,
  },
];

// ─── Sessions ───────────────────────────────────────────────────────────────

/** Players only (capacity = how many), or the full slot. */
type SeedSlot =
  | string[]
  | { capacity?: number; players?: string[]; queue?: string[] };

interface SeedItem {
  song: string;
  key?: string;
  tempo?: number;
  note?: string;
  /** By category id. The session's default slots left out are empty, for one. */
  lineup?: Record<string, SeedSlot>;
  /** Default slots this song doesn't have (JAM-3). */
  without?: string[];
}

interface SeedSession {
  id: string;
  title: string;
  theme?: string;
  description?: string;
  /** The n-th Wednesday from today (1 = the next one, -1 = the last one). */
  week: number;
  /** Club time, default "19:00". */
  time?: string;
  status: SessionState;
  /** [full, short], default the club room. */
  venue?: [string, string];
  /** Category ids of the slots every song gets; default DEFAULT_INSTRUMENTS. */
  instruments?: string[];
  /** Default 40. */
  listenerCapacity?: number;
  /** Default Tomáš. */
  manager?: string;
  setlist?: SeedItem[];
  /** In registration order; who attends follows from the capacity. */
  listeners?: { attending: string[]; waitlisted?: string[] };
}

const CLUB_ROOM: [string, string] = ["FI MUNI, Room A217", "A217"];

export const SEED_SESSIONS: SeedSession[] = [
  // ── Past ──
  {
    id: "welcome-jam",
    title: "Welcome Jam",
    description: "First jam of the semester. Come meet the club!",
    week: -11,
    status: "FINISHED",
    manager: "user-hana",
    setlist: [
      {
        song: "song-valerie",
        lineup: {
          vocals: ["user-eva"],
          guitar: ["user-adam"],
          bass: ["user-jakub"],
          drums: ["user-marek"],
          keys: ["user-lucie"],
        },
      },
      {
        song: "song-hey-jude",
        lineup: {
          vocals: ["user-ninka"],
          guitar: [SEED_VIEWER_ID],
          bass: ["user-klara"],
          drums: ["user-tomas"],
          keys: ["user-hana"],
        },
      },
      // Just voice and guitar.
      {
        song: "song-hallelujah-buckley",
        without: ["bass", "drums", "keys"],
        lineup: { vocals: ["user-lucie"], guitar: ["user-adam"] },
      },
    ],
    listeners: { attending: ["user-ondrej"] },
  },
  {
    id: "indie-classics",
    title: "Indie Classics",
    theme: "2000s indie rock",
    week: -9,
    status: "FINISHED",
    setlist: [
      {
        song: "song-mr-brightside",
        lineup: {
          vocals: ["user-eva"],
          guitar: [SEED_VIEWER_ID],
          bass: ["user-jakub"],
          drums: ["user-marek"],
          keys: ["user-lucie"],
        },
      },
      // Nobody played keys.
      {
        song: "song-do-i-wanna-know",
        lineup: {
          vocals: ["user-klara"],
          guitar: ["user-adam"],
          bass: [SEED_VIEWER_ID],
          drums: ["user-tomas"],
        },
      },
      {
        song: "song-last-nite",
        lineup: {
          vocals: ["user-ninka"],
          guitar: ["user-adam"],
          bass: ["user-jakub"],
          drums: ["user-marek"],
        },
      },
    ],
    listeners: { attending: ["user-hana", "user-ondrej"] },
  },
  // Cancelled after sign-ups opened: cancelling signed everyone out and
  // deleted its setlist, so its songs are plain suggestions again (JAM-9).
  {
    id: "halloween-covers",
    title: "Halloween Covers",
    theme: "Spooky classics",
    description: "Cancelled — the room is booked for an exam.",
    week: -7,
    status: "CANCELLED",
  },
  {
    id: "motown-night",
    title: "Motown Night",
    theme: "60s soul",
    week: -5,
    status: "FINISHED",
    setlist: [
      // Two singers in one slot, nobody on keys, and a violin slot although
      // the violin is hidden from the inventory now.
      {
        song: "song-my-girl",
        lineup: {
          vocals: ["user-eva", "user-klara"],
          guitar: ["user-adam"],
          bass: ["user-jakub"],
          drums: ["user-tomas"],
          violin: ["user-zuzana"],
        },
      },
      {
        song: "song-i-want-you-back",
        lineup: {
          vocals: ["user-lucie"],
          guitar: [SEED_VIEWER_ID],
          bass: ["user-klara"],
          drums: ["user-marek"],
          keys: ["user-hana"],
        },
      },
      // Valerie's second time.
      {
        song: "song-valerie",
        lineup: {
          vocals: ["user-sofia"],
          guitar: ["user-adam"],
          bass: [SEED_VIEWER_ID],
          drums: ["user-tomas"],
          keys: ["user-ondrej"],
        },
      },
    ],
    listeners: { attending: ["user-matej", "user-ninka"] },
  },
  // Two sessions on the same day.
  {
    id: "beginners-jam",
    title: "Beginners' Jam",
    theme: "First steps on stage",
    week: -3,
    time: "16:00",
    status: "FINISHED",
    // Most slots stayed empty.
    setlist: [
      {
        song: "song-knockin",
        lineup: { vocals: ["user-sofia"], guitar: ["user-maximilian"] },
      },
    ],
    listeners: { attending: ["user-matej"] },
  },
  {
    id: "grunge-revival",
    title: "Grunge Revival",
    week: -3,
    status: "FINISHED",
    setlist: [
      {
        song: "song-smells-like-teen-spirit",
        without: ["keys"],
        lineup: {
          vocals: ["user-klara"],
          guitar: ["user-adam"],
          bass: ["user-jakub"],
          drums: ["user-marek"],
        },
      },
      {
        song: "song-black-hole-sun",
        lineup: {
          vocals: ["user-ninka"],
          guitar: ["user-maximilian"],
          bass: [SEED_VIEWER_ID],
          drums: ["user-tomas"],
          keys: ["user-hana"],
        },
      },
    ],
  },

  // ── Upcoming ──

  // The next session, with every kind of slot.
  {
    id: "funk-soul-jam",
    title: "Funk & Soul Jam",
    theme: "Grooves from the 70s",
    description:
      "Grab a slot on any song. Arrangements are agreed on Discord; horns welcome.",
    week: 1,
    status: "SIGNUPS_OPEN",
    setlist: [
      // Every slot taken; drums and keys have substitute queues.
      {
        song: "song-superstition",
        key: "E♭m",
        tempo: 100,
        note: "Clavinet sound on keys",
        lineup: {
          vocals: ["user-eva"],
          guitar: ["user-adam"],
          bass: ["user-jakub"],
          drums: {
            players: ["user-marek"],
            queue: ["user-sofia", "user-tomas"],
          },
          keys: { players: ["user-lucie"], queue: ["user-hana"] },
        },
      },
      // The viewer plays bass. Two-person slots, one half full; an extra sax slot.
      {
        song: "song-september",
        key: "A",
        tempo: 126,
        lineup: {
          vocals: { capacity: 2, players: ["user-klara"] },
          guitar: ["user-maximilian", "user-adam"],
          bass: [SEED_VIEWER_ID],
          drums: ["user-tomas"],
          sax: ["user-ondrej"],
        },
      },
      // The viewer is second in the guitar queue.
      {
        song: "song-get-lucky",
        key: "F♯m",
        tempo: 116,
        lineup: {
          guitar: {
            players: ["user-adam"],
            queue: ["user-maximilian", SEED_VIEWER_ID],
          },
          bass: ["user-klara"],
          keys: ["user-hana"],
        },
      },
      {
        song: "song-aint-no-sunshine",
        key: "Am",
        tempo: 78,
        note: "Just voice and guitar",
        without: ["bass", "drums", "keys"],
        lineup: { vocals: ["user-ninka"] },
      },
      // No key or tempo yet, nobody signed up.
      { song: "song-valerie" },
    ],
    listeners: { attending: ["user-matej", "user-zuzana", "user-ninka"] },
  },
  // Same day, earlier. Every slot and every listener place is taken (JAM-7);
  // the viewer is first on the listener waitlist.
  {
    id: "acoustic-warm-up",
    title: "Acoustic Warm-up",
    theme: "Unplugged before the main jam",
    week: 1,
    time: "17:00",
    status: "SIGNUPS_OPEN",
    instruments: ["vocals", "guitar"],
    listenerCapacity: 3,
    manager: "user-hana",
    setlist: [
      {
        song: "song-banana-pancakes",
        lineup: {
          vocals: ["user-sofia"],
          guitar: { players: ["user-maximilian"], queue: ["user-adam"] },
        },
      },
      {
        song: "song-riptide",
        lineup: {
          vocals: ["user-lucie", "user-klara"],
          guitar: ["user-adam"],
        },
      },
    ],
    listeners: {
      attending: ["user-jakub", "user-eva", "user-ninka"],
      waitlisted: [SEED_VIEWER_ID, "user-matej"],
    },
  },
  // Sign-ups closed, in a smaller venue, nobody coming to listen yet.
  {
    id: "late-night-blues",
    title: "Late Night Blues",
    theme: "12-bar blues",
    week: 3,
    time: "21:00",
    status: "SIGNUPS_CLOSED",
    venue: ["Club Basement, Botanická 68a", "Basement"],
    listenerCapacity: 25,
    setlist: [
      {
        song: "song-thrill-is-gone",
        key: "Bm",
        tempo: 92,
        lineup: {
          vocals: ["user-hana"],
          guitar: [SEED_VIEWER_ID],
          bass: ["user-jakub"],
          drums: ["user-marek"],
          keys: ["user-ondrej"],
        },
      },
      {
        song: "song-jam-blues",
        key: "F",
        note: "Solos go round the room; count in with the drummer.",
        lineup: {
          guitar: ["user-adam", "user-maximilian"],
          bass: ["user-klara"],
          drums: ["user-tomas"],
          keys: ["user-lucie"],
        },
      },
    ],
  },
  // Cancelled before anything was planned, on the same day as Late Night Blues.
  {
    id: "punk-night",
    title: "Punk Night",
    theme: "70s and 80s punk",
    description: "Cancelled — not enough drummers this time.",
    week: 3,
    status: "CANCELLED",
  },
  // Sign-ups open, nobody signed up yet.
  {
    id: "britpop-night",
    title: "Britpop Night",
    theme: "90s British guitar pop",
    description:
      "Grab an instrument slot on any song — each slot holds one musician.",
    week: 5,
    status: "SIGNUPS_OPEN",
    setlist: [
      { song: "song-wonderwall", key: "F♯m", tempo: 87 },
      { song: "song-song-2" },
      { song: "song-common-people", key: "C", tempo: 144 },
      { song: "song-bitter-sweet-symphony" },
    ],
  },
  // Drafts: visible to managers only.
  {
    id: "movie-soundtracks",
    title: "Movie Soundtracks",
    theme: "Songs from films",
    week: 7,
    status: "DRAFT",
    setlist: [
      { song: "song-eye-of-the-tiger" },
      { song: "song-bohemian-rhapsody" },
    ],
  },
  // A bare draft: no theme, no instruments, no setlist.
  {
    id: "winter-break-jam",
    title: "Winter Break Jam",
    week: 9,
    status: "DRAFT",
    instruments: [],
  },
];

// ─── Dates ──────────────────────────────────────────────────────────────────

const DAY = 86_400_000;
const HOUR = 3_600_000;
const WEDNESDAY = 3;

const daysBefore = (now: Date, days: number) =>
  new Date(now.getTime() - days * DAY);

// Minutes the club time zone is ahead of UTC at an instant: 60 or 120.
// The wall-clock time there, read as if it were UTC, minus the instant itself.
const clubOffsetMinutes = (instant: Date): number => {
  const wallClock = new Intl.DateTimeFormat("sv-SE", {
    timeZone: CLUB_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(instant);
  const asUtc = new Date(`${wallClock.replace(" ", "T")}:00Z`);
  return Math.round((asUtc.getTime() - instant.getTime()) / 60_000);
};

/** The n-th Wednesday from today at a club time: 1 is the next one, -1 the last one. */
const wednesday = (now: Date, week: number, time: string): Date => {
  const today = new Date(`${toZonedIsoDate(now, CLUB_TIME_ZONE)}T00:00:00Z`);
  const weekday = today.getUTCDay();
  const days =
    week > 0
      ? ((WEDNESDAY - weekday + 7) % 7 || 7) + 7 * (week - 1)
      : -(((weekday - WEDNESDAY + 7) % 7 || 7) + 7 * (-week - 1));
  const date = new Date(today.getTime() + days * DAY)
    .toISOString()
    .slice(0, "YYYY-MM-DD".length);
  const guess = new Date(`${date}T${time}:00Z`);
  return new Date(guess.getTime() - clubOffsetMinutes(guess) * 60_000);
};

// ─── Loading ────────────────────────────────────────────────────────────────

/** Every slot of a setlist song: the session's default ones plus any extra in the lineup. */
const slotsOf = (session: SeedSession, item: SeedItem) => {
  const offered = (session.instruments ?? DEFAULT_INSTRUMENTS).filter(
    (id) => !item.without?.includes(id)
  );
  const extra = Object.keys(item.lineup ?? {}).filter(
    (id) => !offered.includes(id)
  );
  return [...offered, ...extra].map((categoryId) => {
    const seeded = item.lineup?.[categoryId] ?? [];
    const slot = Array.isArray(seeded) ? { players: seeded } : seeded;
    const players = slot.players ?? [];
    return {
      categoryId,
      capacity: slot.capacity ?? Math.max(1, players.length),
      players,
      queue: slot.queue ?? [],
    };
  });
};

/** Empties every table, children first. */
const clear = async (db: Db) => {
  await db.delete(schema.listenerRegistration);
  await db.delete(schema.performerSignup);
  await db.delete(schema.slot);
  await db.delete(schema.setlistItem);
  await db.delete(schema.jamSession);
  await db.delete(schema.songVote);
  await db.delete(schema.songSuggestion);
  await db.delete(schema.song);
  await db.delete(schema.memberInstrument);
  await db.delete(schema.session);
  await db.delete(schema.account);
  await db.delete(schema.verification);
  await db.delete(schema.user);
  await db.delete(schema.clubInstrument);
  await db.delete(schema.instrumentCategory);
};

/**
 * Replaces everything in the database with the seed data, dated relative to `now`.
 * Accounts registered by hand are deleted too.
 */
export const seed = async (db: Db, now = new Date()): Promise<void> => {
  await clear(db);

  await db.insert(schema.instrumentCategory).values(SEED_INSTRUMENTS);
  await db.insert(schema.clubInstrument).values(SEED_CLUB_INSTRUMENTS);

  const joinedAt = new Map(
    SEED_USERS.map((u) => [u.id, daysBefore(now, u.joined)])
  );
  const joined = (userId: string) => joinedAt.get(userId) ?? now;

  // Seeded users have no password (no ACCOUNT row), so nobody can log in as them.
  await db.insert(schema.user).values(
    SEED_USERS.map((u) => {
      const status = u.status ?? "APPROVED";
      const createdAt = joined(u.id);
      // Approved accounts were approved by the viewer a day later.
      const approved = status === "APPROVED" && u.id !== SEED_VIEWER_ID;
      return {
        id: u.id,
        name: u.name,
        surname: u.surname,
        email: u.email,
        emailVerified: true,
        role: u.role ?? "member",
        accountStatus: status,
        approvedAt: approved ? new Date(createdAt.getTime() + DAY) : null,
        approvedBy: approved ? SEED_VIEWER_ID : null,
        termsAcceptedAt: createdAt,
        photoConsent: u.photoConsent ?? true,
        createdAt,
        updatedAt: createdAt,
      };
    })
  );

  await db.insert(schema.memberInstrument).values(
    SEED_USERS.flatMap((u) =>
      (u.instruments ?? []).map((categoryId) => ({
        userId: u.id,
        categoryId,
      }))
    )
  );

  await db.insert(schema.song).values(
    SEED_SONGS.map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      album: s.album ?? null,
      genre: s.genre ?? null,
      externalSource: s.externalId ? "deezer" : null,
      externalId: s.externalId ?? null,
      link: s.link ?? null,
      createdAt: daysBefore(now, s.daysAgo),
    }))
  );

  // A song with an author or votes is on the agenda; the suggestion has the
  // song's id. The rest were put straight on a setlist.
  const suggested = SEED_SONGS.filter(
    (s) => s.by !== null || (s.votes?.length ?? 0) > 0
  );
  await db.insert(schema.songSuggestion).values(
    suggested.map((s) => ({
      id: s.id,
      songId: s.id,
      suggestedBy: s.by,
      suggestedAt: daysBefore(now, s.daysAgo),
    }))
  );

  // A vote is cast once both the suggestion and the voter exist, an hour apart.
  await db.insert(schema.songVote).values(
    suggested.flatMap((s) => {
      const voters = [
        ...(s.by && !s.authorUnvoted ? [s.by] : []),
        ...(s.votes ?? []),
      ];
      const suggestedAt = daysBefore(now, s.daysAgo).getTime();
      return voters.map((userId, index) => ({
        userId,
        suggestionId: s.id,
        createdAt: new Date(
          Math.max(suggestedAt, joined(userId).getTime()) + index * HOUR
        ),
      }));
    })
  );

  await db.insert(schema.jamSession).values(
    SEED_SESSIONS.map((s) => {
      const startsAt = wednesday(now, s.week, s.time ?? "19:00");
      const [venue, venueShort] = s.venue ?? CLUB_ROOM;
      // Planned four weeks ahead.
      const createdAt = new Date(startsAt.getTime() - 28 * DAY);
      return {
        id: s.id,
        title: s.title,
        theme: s.theme ?? null,
        description: s.description ?? null,
        startsAt,
        venue,
        venueShort,
        listenerCapacity: s.listenerCapacity ?? 40,
        status: s.status,
        managerId: s.manager ?? "user-tomas",
        createdAt,
        updatedAt: createdAt,
      };
    })
  );

  // Item ids are "<session>-<position>", slot ids "<item>-<category>".
  const items = SEED_SESSIONS.flatMap((session) =>
    (session.setlist ?? []).map((item, index) => ({
      session,
      item,
      id: `${session.id}-${index + 1}`,
      position: index + 1,
    }))
  );
  await db.insert(schema.setlistItem).values(
    items.map(({ session, item, id, position }) => ({
      id,
      sessionId: session.id,
      songId: item.song,
      position,
      songKey: item.key ?? null,
      tempo: item.tempo ?? null,
      note: item.note ?? null,
    }))
  );

  const slots = items.flatMap(({ session, item, id }) =>
    slotsOf(session, item).map((slot) => ({
      ...slot,
      id: `${id}-${slot.categoryId}`,
      setlistItemId: id,
      // Sign-ups opened two weeks before the session.
      signupsFrom: wednesday(now, session.week, "19:00").getTime() - 14 * DAY,
    }))
  );
  await db.insert(schema.slot).values(
    slots.map(({ id, setlistItemId, categoryId, capacity }) => ({
      id,
      setlistItemId,
      categoryId,
      capacity,
    }))
  );

  // Players signed up first, substitutes after them, in queue order: one
  // sequence per slot, the first `capacity` of which play.
  await db.insert(schema.performerSignup).values(
    slots.flatMap((slot) =>
      [...slot.players, ...slot.queue].map((userId, position) => ({
        id: `${slot.id}-${userId}`,
        slotId: slot.id,
        userId,
        position,
        createdAt: new Date(slot.signupsFrom + position * HOUR),
      }))
    )
  );

  await db.insert(schema.listenerRegistration).values(
    SEED_SESSIONS.flatMap((s) => {
      const signupsFrom = wednesday(now, s.week, "19:00").getTime() - 14 * DAY;
      const { attending = [], waitlisted = [] } = s.listeners ?? {};
      // One sequence; the first `listenerCapacity` attend, the rest wait.
      return [...attending, ...waitlisted].map((userId, position) => ({
        sessionId: s.id,
        userId,
        position,
        createdAt: new Date(signupsFrom + position * HOUR),
      }));
    })
  );
};
