import { describe, expect, it } from "vitest";

import type { SessionFormInput } from "../schemas";
import type { EditableSession } from "../types";
import { countSignOuts, formatSignOuts } from "./sign-outs";

const SAVED: Pick<
  EditableSession,
  "listenerCapacity" | "listenerCount" | "setlist"
> = {
  listenerCapacity: 40,
  listenerCount: 43,
  setlist: [
    {
      id: "wonderwall",
      title: "Wonderwall",
      artist: "Oasis",
      externalId: "dz-1",
      slots: [
        { categoryId: "vocals", capacity: 1, signedUp: 2 },
        { categoryId: "guitar", capacity: 3, signedUp: 3 },
      ],
    },
    {
      id: "song-2",
      title: "Song 2",
      artist: "Blur",
      slots: [{ categoryId: "drums", capacity: 1, signedUp: 1 }],
    },
  ],
};

type FormItem = SessionFormInput["setlist"][number];

const WONDERWALL: FormItem = {
  source: "song",
  songId: "wonderwall",
  externalId: "dz-1",
  title: "Wonderwall",
  artist: "Oasis",
  slots: [
    { categoryId: "vocals", capacity: 1 },
    { categoryId: "guitar", capacity: 3 },
  ],
};

const SONG_2: FormItem = {
  source: "song",
  songId: "song-2",
  title: "Song 2",
  artist: "Blur",
  slots: [{ categoryId: "drums", capacity: 1 }],
};

// form — the form as saved, with the given setlist
const form = (
  setlist: FormItem[] = [WONDERWALL, SONG_2],
  listenerCapacity = 40
): SessionFormInput => ({
  title: "Britpop Night",
  theme: "",
  description: "",
  startsAt: "2026-10-28T19:00",
  venue: "A217",
  listenerCapacity,
  setlist,
});

describe("countSignOuts", () => {
  it("signs nobody out when nothing is lowered or removed", () => {
    expect(countSignOuts(SAVED, form())).toEqual({
      players: 0,
      listeners: 0,
    });
  });

  it("signs out every player of a removed song", () => {
    expect(countSignOuts(SAVED, form([SONG_2])).players).toBe(5);
  });

  it("signs out every player of a removed slot", () => {
    const next = form([WONDERWALL, { ...SONG_2, slots: [] }]);
    expect(countSignOuts(SAVED, next).players).toBe(1);
  });

  it("signs out the players over a lowered capacity, not the waitlist", () => {
    const lowered = {
      ...WONDERWALL,
      slots: [
        { categoryId: "vocals", capacity: 1 },
        { categoryId: "guitar", capacity: 1 },
      ],
    };
    expect(countSignOuts(SAVED, form([lowered, SONG_2])).players).toBe(2);
  });

  it("keeps the players of a song removed and picked again", () => {
    const picked: FormItem = {
      source: "catalog",
      externalId: "dz-1",
      title: "Wonderwall",
      artist: "Oasis",
      slots: WONDERWALL.slots,
    };
    expect(countSignOuts(SAVED, form([picked, SONG_2])).players).toBe(0);
  });

  it("signs out the listeners over a lowered capacity", () => {
    expect(countSignOuts(SAVED, form(undefined, 38)).listeners).toBe(2);
    expect(countSignOuts(SAVED, form(undefined, 50)).listeners).toBe(0);
  });
});

describe("formatSignOuts", () => {
  it("names who is signed out", () => {
    expect(formatSignOuts({ players: 2, listeners: 1 })).toBe(
      "2 players and 1 listener"
    );
    expect(formatSignOuts({ players: 1, listeners: 0 })).toBe("1 player");
    expect(formatSignOuts({ players: 0, listeners: 0 })).toBeNull();
  });
});
