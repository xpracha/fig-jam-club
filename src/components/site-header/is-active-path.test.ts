import { describe, expect, it } from "vitest";

import { isActivePath } from "./is-active-path";

describe("isActivePath", () => {
  it("is active on the exact page", () => {
    expect(isActivePath("/sessions", "/sessions")).toBe(true);
  });

  it("is active on a nested page", () => {
    expect(isActivePath("/sessions/42", "/sessions")).toBe(true);
    expect(isActivePath("/sessions/42/edit", "/sessions")).toBe(true);
  });

  it("is not active on a route that only shares a prefix", () => {
    expect(isActivePath("/sessions-archive", "/sessions")).toBe(false);
  });

  it("is not active on an unrelated page", () => {
    expect(isActivePath("/songs", "/sessions")).toBe(false);
  });

  it("marks the home link active only on the home page", () => {
    expect(isActivePath("/", "/")).toBe(true);
    expect(isActivePath("/sessions", "/")).toBe(false);
  });
});
