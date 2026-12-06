import { describe, expect, it } from "vitest";

import { formatQueueStatus } from "./slot-state";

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
