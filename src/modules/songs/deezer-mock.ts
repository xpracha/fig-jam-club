// Stand-in for the Deezer API until it is wired up. Tracks that are also seeded
// songs (server/db/seed.ts) have the same Deezer ids there; deezer.test.ts checks it.
import type { DeezerTrack } from "./deezer";

const track = (
  deezerId: number,
  title: string,
  artist: string,
  album: string,
  genre: string
): DeezerTrack => ({ deezerId, title, artist, album, coverUrl: null, genre });

export const MOCK_DEEZER_CATALOG: DeezerTrack[] = [
  track(3_000_102, "Superstition", "Stevie Wonder", "Talking Book", "Funk"),
  track(
    3_100_001,
    "Superstition (Live)",
    "Stevie Wonder",
    "Live at Last",
    "Funk"
  ),
  track(
    3_100_002,
    "Superstition",
    "Jeff Beck",
    "Beck, Bogert & Appice",
    "Rock"
  ),
  track(3_000_115, "Get Lucky", "Daft Punk", "Random Access Memories", "Funk"),
  track(
    3_100_003,
    "Uptown Funk",
    "Mark Ronson, Bruno Mars",
    "Uptown Special",
    "Funk"
  ),
  track(3_100_004, "Lovely Day", "Bill Withers", "Menagerie", "Soul"),
  track(3_000_201, "Dreams", "Fleetwood Mac", "Rumours", "Rock"),
  track(3_000_203, "Creep", "Radiohead", "Pablo Honey", "Alternative"),
  track(3_000_104, "Mr. Brightside", "The Killers", "Hot Fuss", "Indie"),
];
