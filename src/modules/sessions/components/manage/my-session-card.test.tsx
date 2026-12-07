import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ManagedSession } from "../../types";
import { MySessionCard } from "./my-session-card";

const SESSION: ManagedSession = {
  id: "funk-soul-jam",
  title: "Funk & Soul Jam",
  startsAt: "2026-12-10T19:00",
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  status: "SIGNUPS_OPEN",
  manager: "Hana Nováková",
  songCount: 1,
  filledPlaces: 3,
  totalPlaces: 8,
  listenerCount: 5,
  listenerCapacity: 40,
};

describe("MySessionCard", () => {
  it("shows the state, how full the session is and links to it", () => {
    render(<MySessionCard session={SESSION} showManager={false} />);

    const card = screen.getByRole("region", { name: "Funk & Soul Jam" });
    expect(within(card).getByText("Published · sign-ups open")).toBeVisible();
    expect(within(card).getByText("1 song")).toBeVisible();
    expect(within(card).getByText("3/8 places filled")).toBeVisible();
    expect(within(card).getByText("5/40 listeners")).toBeVisible();
    expect(within(card).queryByText(/Hana/u)).not.toBeInTheDocument();
    expect(within(card).getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/sessions/funk-soul-jam/edit"
    );
    expect(
      within(card).getByRole("link", { name: "Open session" })
    ).toHaveAttribute("href", "/sessions/funk-soul-jam");
  });

  it("names the manager for admins", () => {
    render(<MySessionCard session={SESSION} showManager />);

    expect(screen.getByText(/Hana Nováková/u)).toBeVisible();
  });
});
