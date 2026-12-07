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
  track(2_505_668, "Superstition", "Stevie Wonder", "Talking Book", "Funk"),
  track(
    846_480_662,
    "Superstition (Live)",
    "Stevie Wonder",
    "Natural Wonder",
    "Funk"
  ),
  track(
    1_067_039,
    "Superstition",
    "Jeff Beck",
    "Beck, Bogert & Appice",
    "Rock"
  ),
  track(67_238_735, "Get Lucky", "Daft Punk", "Random Access Memories", "Funk"),
  track(
    92_734_438,
    "Uptown Funk",
    "Mark Ronson, Bruno Mars",
    "Uptown Special",
    "Funk"
  ),
  track(99_199_104, "Lovely Day", "Bill Withers", "Menagerie", "Soul"),
  track(63_480_987, "Dreams", "Fleetwood Mac", "Rumours", "Rock"),
  track(138_547_415, "Creep", "Radiohead", "Pablo Honey", "Alternative"),
  track(2_947_340, "Mr. Brightside", "The Killers", "Hot Fuss", "Indie"),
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
