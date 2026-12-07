import { describe, expect, it } from "vitest";

import type { SlotPerson } from "@/components/slot/slot-state";

import { getMockSession, MOCK_CURRENT_USER_ID } from "../mock";
import type { SetlistItem, SetlistSlot } from "../types";
import {
  countPlaces,
  filterSlots,
  formatStillNeeded,
  getSetlistSlotState,
  hasFreePlace,
  isViewerSlot,
  isViewerSpot,
  markViewer,
} from "./slots";

const BRITPOP = getMockSession("britpop-night");

const { setlist } = markViewer(BRITPOP, MOCK_CURRENT_USER_ID);

const person = (id: string, isViewer = false): SlotPerson => ({
  id,
  name: id,
  surname: "",
  isViewer,
});

const slot = (
  players: SlotPerson[],
  { capacity = 1, queue = [] as SlotPerson[], instrument = "Bass" } = {}
): SetlistSlot => ({ instrument, capacity, players, queue });

const item = (position: number, slots: SetlistSlot[]): SetlistItem => ({
  id: String(position),
  position,
  song: { id: String(position), title: `Song ${position}`, artist: "Artist" },
  slots,
});

describe("getSetlistSlotState", () => {
  it("is open when a place is free", () => {
    expect(getSetlistSlotState(slot([]))).toBe("open");
  });

  it("is full when someone else holds every place", () => {
    expect(getSetlistSlotState(slot([person("a")]))).toBe("full");
  });

  it("is mine when the viewer plays", () => {
    expect(getSetlistSlotState(slot([person("me", true)]))).toBe("mine");
  });

  it("is queued when the viewer waits in the queue", () => {
    expect(
      getSetlistSlotState(slot([person("a")], { queue: [person("me", true)] }))
    ).toBe("queued");
  });
});

describe("isViewerSpot", () => {
  it.each([
    ["plays", slot([person("me", true)]), true],
    [
      "waits in the queue",
      slot([person("a")], { queue: [person("me", true)] }),
      true,
    ],
    [
      "is not in the slot",
      slot([person("a")], { queue: [person("b")] }),
      false,
    ],
  ])("the viewer %s → %s", (_, target, expected) => {
    expect(isViewerSpot(target)).toBe(expected);
  });
});

describe("markViewer", () => {
  it("flags only the viewer", () => {
    const marked = markViewer(BRITPOP, MOCK_CURRENT_USER_ID);
    const people = marked.setlist.flatMap((i) =>
      i.slots.flatMap((s) => s.players)
    );
    expect(people.filter((p) => p.isViewer).map((p) => p.id)).toEqual([
      MOCK_CURRENT_USER_ID,
      MOCK_CURRENT_USER_ID,
      MOCK_CURRENT_USER_ID,
    ]);
  });

  it("flags nobody for an anonymous visitor", () => {
    const marked = markViewer(BRITPOP, undefined);
    expect(
      marked.setlist.some((i) =>
        i.slots.some((s) => s.players.some((p) => p.isViewer))
      )
    ).toBe(false);
  });
});

describe("filterSlots", () => {
  it("keeps only the viewer's slots with their songs", () => {
    expect(
      filterSlots(setlist, isViewerSlot).flatMap(({ song, slots }) =>
        slots.map((s) => `${s.instrument} · ${song.title}`)
      )
    ).toEqual([
      "Bass · Wonderwall",
      "Bass · Common People",
      "Microphone · Bitter Sweet Symphony",
    ]);
  });

  it("drops items without matching slots and sorts by position", () => {
    const result = filterSlots(
      [
        item(3, [slot([])]),
        item(2, [slot([person("a")])]),
        item(1, [slot([])]),
      ],
      hasFreePlace
    );
    expect(result.map(({ position }) => position)).toEqual([1, 3]);
  });

  it("does not modify the input", () => {
    const input = [item(1, [slot([]), slot([person("a")])])];
    filterSlots(input, hasFreePlace);
    expect(input[0].slots).toHaveLength(2);
  });
});

describe("countPlaces", () => {
  it("counts total and free places of the mock session", () => {
    expect(countPlaces(setlist)).toEqual({ total: 23, free: 7 });
  });

  it("counts free places in multi-player slots", () => {
    expect(
      countPlaces([item(1, [slot([person("a")], { capacity: 3 })])])
    ).toEqual({ total: 3, free: 2 });
  });

  it("is 0 for an empty setlist", () => {
    expect(countPlaces([])).toEqual({ total: 0, free: 0 });
  });
});

describe("formatStillNeeded", () => {
  it("matches the design text for the mock session", () => {
    expect(formatStillNeeded(filterSlots(setlist, hasFreePlace))).toBe(
      "Drums on #2 · Guitar, Keys on #3 · 4 slots on #4"
    );
  });

  it("is empty when nothing is needed", () => {
    expect(formatStillNeeded([])).toBe("");
  });
});
