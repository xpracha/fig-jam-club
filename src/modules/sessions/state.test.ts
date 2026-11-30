import { describe, expect, it } from "vitest";

import {
  availableActions,
  hasStarted,
  isEditable,
  nextState,
  toPragueLocal,
} from "./state";

describe("session state machine", () => {
  it("offers only the transitions from the README", () => {
    expect(availableActions("DRAFT")).toEqual(["publish", "cancel"]);
    expect(availableActions("SIGNUPS_OPEN")).toEqual([
      "closeSignups",
      "finish",
      "cancel",
    ]);
    expect(availableActions("SIGNUPS_CLOSED")).toEqual([
      "reopenSignups",
      "finish",
      "cancel",
    ]);
    expect(availableActions("FINISHED")).toEqual([]);
    expect(availableActions("CANCELLED")).toEqual([]);
  });

  it("moves to the next state", () => {
    expect(nextState("DRAFT", "publish")).toBe("SIGNUPS_OPEN");
    expect(nextState("SIGNUPS_OPEN", "finish")).toBe("FINISHED");
    expect(nextState("SIGNUPS_CLOSED", "reopenSignups")).toBe("SIGNUPS_OPEN");
    expect(nextState("DRAFT", "finish")).toBeUndefined();
  });

  it("locks finished and cancelled sessions", () => {
    expect(isEditable("SIGNUPS_CLOSED")).toBe(true);
    expect(isEditable("FINISHED")).toBe(false);
    expect(isEditable("CANCELLED")).toBe(false);
  });
});

describe("hasStarted", () => {
  // 18:30 UTC = 19:30 in Prague (CET, UTC+1).
  const now = new Date("2026-11-25T18:30:00Z");

  it("compares in Europe/Prague time", () => {
    expect(toPragueLocal(now)).toBe("2026-11-25T19:30");
    expect(hasStarted("2026-11-25T19:00", now)).toBe(true);
    expect(hasStarted("2026-11-25T20:00", now)).toBe(false);
  });
});
