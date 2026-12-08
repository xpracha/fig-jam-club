import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Home from "./page";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/modules/sessions/server", () => ({
  getNextSession: vi.fn(),
  getPastSessions: vi.fn(),
}));
vi.mock("@/modules/users/server", () => ({ getAccess: vi.fn() }));

describe("Home", () => {
  it("renders the hero with the signed-out calls to action while loading", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { level: 1, name: /play together/iu })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join the club" })).toHaveAttribute(
      "href",
      "/signup"
    );
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login"
    );
    expect(
      screen.queryByRole("link", { name: "See upcoming sessions" })
    ).not.toBeInTheDocument();
  });

  it("shows the session sections while their data loads", () => {
    render(<Home />);

    expect(screen.getByText("Next session")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Past sessions" })
    ).toBeInTheDocument();
  });
});
