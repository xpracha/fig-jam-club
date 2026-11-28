import { describe, expect, it } from "vitest";

import { MOCK_CURRENT_USER_ID, MOCK_SESSION_DETAILS } from "../mock";
import type { SetlistItem, Slot } from "../types";
import {
  countSlots,
  filterSlotsByState,
  formatStillNeeded,
  getSlotState,
} from "./slots";

const [{ setlist }] = MOCK_SESSION_DETAILS;

const slot = (performerId: string | null, name = "Bass"): Slot => ({
  setlistItemId: 1,
  instrument: { id: "1", name, active: true },
  performer: performerId ? { id: performerId, name: performerId } : null,
});

const item = (position: number, slots: Slot[]): SetlistItem => ({
  id: position,
  position,
  song: { id: String(position), title: `Song ${position}`, artist: "Artist" },
  slots,
});

describe("getSlotState", () => {
  it("is none when nobody holds the slot", () => {
    expect(getSlotState(slot(null), "me")).toBe("none");
  });

  it("is mine when the current user holds the slot", () => {
    expect(getSlotState(slot("me"), "me")).toBe("mine");
  });

  it("is other when someone else holds the slot", () => {
    expect(getSlotState(slot("you"), "me")).toBe("other");
  });

  it("is other for a held slot when nobody is logged in", () => {
    expect(getSlotState(slot("you"), null)).toBe("other");
  });
});

describe("filterSlotsByState", () => {
  it("keeps only the current user's slots with their songs", () => {
    const mine = filterSlotsByState(setlist, "mine", MOCK_CURRENT_USER_ID);
    expect(
      mine.flatMap(({ song, slots }) =>
        slots.map((s) => `${s.instrument.name} · ${song.title}`)
      )
    ).toEqual(["Bass · Wonderwall", "Bass · Common People"]);
  });

  it("drops items without matching slots and sorts by position", () => {
    const result = filterSlotsByState(
      [item(3, [slot(null)]), item(2, [slot("a")]), item(1, [slot(null)])],
      "none",
      null
    );
    expect(result.map(({ position }) => position)).toEqual([1, 3]);
  });

  it("does not modify the input", () => {
    const input = [item(1, [slot(null), slot("a")])];
    filterSlotsByState(input, "none", null);
    expect(input[0].slots).toHaveLength(2);
  });
});

describe("countSlots", () => {
  it("counts all and free slots of the mock session", () => {
    expect(countSlots(setlist)).toBe(20);
    expect(countSlots(filterSlotsByState(setlist, "none", null))).toBe(7);
  });

  it("is 0 for an empty setlist", () => {
    expect(countSlots([])).toBe(0);
  });
});

describe("formatStillNeeded", () => {
  it("matches the design text for the mock session", () => {
    expect(formatStillNeeded(filterSlotsByState(setlist, "none", null))).toBe(
      "Drums on #2 · Guitar, Keys on #3 · 4 slots on #4"
    );
  });

  it("is empty when nothing is needed", () => {
    expect(formatStillNeeded([])).toBe("");
  });
});
