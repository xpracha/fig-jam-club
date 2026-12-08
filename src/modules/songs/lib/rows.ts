import type {
  AgendaSong as SessionAgendaSong,
  Song,
} from "@/modules/sessions/types";
import type { song } from "@/server/db/schema";

import type { AgendaSong, ClubSong, SongPerson } from "../types";

// SongRow — a song as stored
export type SongRow = typeof song.$inferSelect;

// VoteRow — the voter of one upvote
interface VoteRow {
  userId: string;
}

// SuggestionRow — a suggestion with its song, author and voters
export interface SuggestionRow {
  suggestedAt: Date;
  song: SongRow;
  author: SongPerson | null;
  votes: VoteRow[];
}

// toClubSong — song row to the club's catalogue entry
export const toClubSong = (row: SongRow): ClubSong => ({
  id: row.id,
  title: row.title,
  artist: row.artist,
  album: row.album,
  genre: row.genre,
  coverUrl: row.coverUrl,
  externalSource: row.externalSource,
  externalId: row.externalId,
  link: row.link,
});

// toAgendaSong — suggestion row to a suggested song of the agenda
export const toAgendaSong = (row: SuggestionRow): AgendaSong => ({
  ...toClubSong(row.song),
  suggestedBy: row.author,
  suggestedAt: row.suggestedAt.toISOString(),
  voterIds: row.votes.map((vote) => vote.userId),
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

// toVotedSong — suggestion row to a setlist candidate with its vote count
export const toVotedSong = (row: {
  song: SongRow;
  votes: VoteRow[];
}): SessionAgendaSong => ({
  ...toSong(row.song),
  votes: row.votes.length,
});
