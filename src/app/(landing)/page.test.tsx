import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Home from "./page";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/modules/sessions/server", () => ({
  getNextSession: vi.fn(),
  getPastSessions: vi.fn(),
}));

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

  it("shows the session sections while their data loads", () => {
    render(<Home />);

    expect(screen.getByText("Next session")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Past sessions" })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open calendar →" })).toBeVisible();
  });
});
