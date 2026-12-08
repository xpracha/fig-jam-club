import type {
  AgendaSong as SessionAgendaSong,
  Song,
} from "@/modules/sessions/types";
import type { song } from "@/server/db/schema";

import type { AgendaSong, SongPerson } from "../types";

// SongRow — a song as stored
export type SongRow = typeof song.$inferSelect;

// VoteRow — the voter of one upvote
interface VoteRow {
  userId: string;
}

// CatalogueSongRow — a song with its suggestion's author and voters; no
// suggestion for a song a manager put straight on a setlist
export type CatalogueSongRow = SongRow & {
  suggestion: {
    suggestedAt: Date;
    author: SongPerson | null;
    votes: VoteRow[];
  } | null;
};

// toCatalogueSong — song row to the song agenda's catalogue entry
export const toCatalogueSong = (row: CatalogueSongRow): AgendaSong => ({
  id: row.id,
  title: row.title,
  artist: row.artist,
  album: row.album,
  genre: row.genre,
  coverUrl: row.coverUrl,
  externalSource: row.externalSource,
  externalId: row.externalId,
  link: row.link,
  suggestedBy: row.suggestion?.author ?? null,
  suggestedAt: (row.suggestion?.suggestedAt ?? row.createdAt).toISOString(),
  voterIds: row.suggestion?.votes.map((vote) => vote.userId) ?? [],
});

// toSong — song row to a song on a setlist
export const toSong = (row: SongRow): Song => ({
  id: row.id,
  title: row.title,
  artist: row.artist,
  coverUrl: row.coverUrl ?? undefined,
  link: row.link ?? undefined,
  genre: row.genre ?? undefined,
  externalId: row.externalId ?? undefined,
});

// toVotedSong — song row to a setlist candidate with its suggestion's vote count
export const toVotedSong = (
  row: SongRow & { suggestion: { votes: VoteRow[] } | null }
): SessionAgendaSong => ({
  ...toSong(row),
  votes: row.suggestion?.votes.length ?? 0,
});
