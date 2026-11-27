import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "./page";

describe("Home", () => {
  it("renders the hero with calls to action", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { level: 1, name: /play together/iu })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See upcoming sessions" })
    ).toHaveAttribute("href", "/sessions");
    expect(screen.getByRole("link", { name: "Join the club" })).toHaveAttribute(
      "href",
      "/signup"
    );
  });

  it("highlights the next session and lists past sessions", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "Britpop Night" })
    ).toBeInTheDocument();
    expect(screen.getByText("Wed, Oct 28 · 19:00")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Past sessions" })
    ).toBeInTheDocument();
    expect(screen.getAllByText("Archived")).toHaveLength(3);
  });
});
