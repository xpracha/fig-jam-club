import { describe, expect, it } from "vitest";

import { isListenerFull, toListenerPlaces } from "./listeners";

describe("toListenerPlaces", () => {
  it("lets the first `capacity` attend and the rest wait in order", () => {
    const places = toListenerPlaces(["a", "b", "c", "d"], 2, "d", false);
    expect(places).toEqual({
      capacity: 2,
      attending: 2,
      waitlisted: 2,
      viewer: { status: "waitlisted", position: 2 },
      viewerPerforms: false,
    });
    expect(isListenerFull(places)).toBe(true);
  });

  it("marks an attending viewer and one without a place", () => {
    expect(toListenerPlaces(["a"], 3, "a", false).viewer).toEqual({
      status: "attending",
    });
    const places = toListenerPlaces(["a"], 3, "z", true);
    expect(places.viewer).toEqual({ status: "none" });
    expect(isListenerFull(places)).toBe(false);
  });
});
