import { describe, expect, it } from "vitest";

import { formatPersonName } from "./format";

describe("formatPersonName", () => {
  it("shortens the surname to an initial", () => {
    expect(
      formatPersonName({ id: "1", name: "Lucie", surname: "Pokorná" })
    ).toBe("Lucie P.");
  });

  it("shows just the name without a surname", () => {
    expect(formatPersonName({ id: "1", name: "Demo", surname: "" })).toBe(
      "Demo"
    );
  });
});
