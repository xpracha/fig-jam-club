// A fake music catalog: a few Deezer tracks in memory, for tests and for
// working offline. Tracks that are also seeded songs (server/db/seed.ts) have
// the same Deezer ids there; fake.test.ts checks it. Browser-safe.
import type { CatalogTrack, MusicCatalog } from "./types";

const track = (
  deezerId: number,
  title: string,
  artist: string,
  album: string,
  genre: string
): CatalogTrack => ({
  externalId: String(deezerId),
  title,
  artist,
  album,
  coverUrl: null,
  genre,
});

export const FAKE_CATALOG_TRACKS: CatalogTrack[] = [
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

export const fakeCatalog: MusicCatalog = {
  search: (query) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return Promise.resolve([]);
    }
    return Promise.resolve(
      FAKE_CATALOG_TRACKS.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.artist.toLowerCase().includes(q)
      )
    );
  },
  getTrack: (externalId) =>
    Promise.resolve(
      FAKE_CATALOG_TRACKS.find((item) => item.externalId === externalId) ?? null
    ),
};
