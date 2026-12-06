import { describe, expect, it } from "vitest";

import { formatQueueStatus, formatSlotStatus } from "./slot-state";

describe("formatQueueStatus", () => {
  it.each([
    [0, 0, "Nobody in the queue yet"],
    [15, 0, "15 in queue"],
    [3, 1, "You're next"],
    [3, 2, "1 ahead of you"],
    [15, 15, "14 ahead of you"],
  ])("%i queued, viewer #%i → %s", (length, position, expected) => {
    expect(formatQueueStatus(length, position)).toBe(expected);
  });
});

describe("formatSlotStatus", () => {
  it.each([
    [0, 1, 0, 0, "Nobody signed up yet"],
    [0, 3, 0, 0, "Nobody signed up yet"],
    [1, 2, 0, 0, "1 place free"],
    [1, 3, 0, 0, "2 places free"],
    [1, 1, 0, 0, "Nobody in the queue yet"],
    [2, 2, 3, 0, "3 in queue"],
    [1, 1, 2, 1, "You're next"],
    [2, 2, 3, 3, "2 ahead of you"],
  ])(
    "%i/%i signed up, %i queued, viewer #%i → %s",
    (filled, capacity, queueLength, viewerQueuePosition, expected) => {
      expect(
        formatSlotStatus({ filled, capacity, queueLength, viewerQueuePosition })
      ).toBe(expected);
    }
  );
});
