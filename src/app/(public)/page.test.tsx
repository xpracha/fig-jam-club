import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "./page";

describe("Home", () => {
  it("renders the club name and a call to action", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "FI-g Jam Club" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Join a jam" })).toBeEnabled();
  });
});
