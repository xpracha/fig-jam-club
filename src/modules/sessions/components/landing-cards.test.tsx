import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { PastSession, UpcomingSession } from "../types";
import { NextSessionCard, NoNextSessionCard } from "./next-session-card";
import { PastSessions } from "./past-session-card";

const NEXT: UpcomingSession = {
  id: "britpop-night",
  title: "Britpop Night",
  startsAt: "2026-12-02T18:00:00.000Z",
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  status: "SIGNUPS_OPEN",
  songCount: 4,
  freeSlotCount: 6,
  musicianCount: 9,
};

const past = (id: string, title: string): PastSession => ({
  id,
  title,
  startsAt: "2026-11-18T18:00:00.000Z",
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  status: "FINISHED",
  setlist: [{ title: "Creep", artist: "Radiohead" }],
});

describe("NextSessionCard", () => {
  it("shows the session in Prague time with its counts", () => {
    render(<NextSessionCard session={NEXT} />);

    expect(
      screen.getByRole("heading", { name: "Britpop Night" })
    ).toBeInTheDocument();
    expect(screen.getByText("Wed, Dec 2 · 19:00")).toBeInTheDocument();
    expect(screen.getByText("Sign-ups open")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View setlist" })).toHaveAttribute(
      "href",
      "/sessions/britpop-night"
    );
  });
});

describe("NoNextSessionCard", () => {
  it("points to the calendar", () => {
    render(<NoNextSessionCard />);

    expect(screen.getByText(/No session is planned yet/u)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open calendar" })).toHaveAttribute(
      "href",
      "/sessions"
    );
  });
});

describe("PastSessions", () => {
  it("lists archived sessions with their songs", () => {
    render(
      <PastSessions
        sessions={[
          past("grunge-revival", "Grunge Revival"),
          past("motown-night", "Motown Night"),
        ]}
      />
    );

    expect(screen.getAllByText("Archived")).toHaveLength(2);
    expect(screen.getAllByText("Creep – Radiohead")).toHaveLength(2);
  });

  it("says so when there are none", () => {
    render(<PastSessions sessions={[]} />);

    expect(screen.getByText("No past sessions yet.")).toBeInTheDocument();
  });
});

describe("locked cards (#108)", () => {
  it.each([
    ["signedOut", "Log in to see it", "/login"],
    ["pending", "Waiting for approval", "/waiting"],
  ] as const)(
    "send a %s visitor to %s instead of the session",
    (access, label, href) => {
      render(<NextSessionCard session={NEXT} access={access} />);

      expect(screen.getByRole("link", { name: label })).toHaveAttribute(
        "href",
        href
      );
      expect(
        screen.queryByRole("link", { name: "View setlist" })
      ).not.toBeInTheDocument();
    }
  );

  it("doesn't link a past session's title for a signed-out visitor", () => {
    render(
      <PastSessions
        sessions={[past("funk-soul-jam", "Funk & Soul Jam")]}
        access="signedOut"
      />
    );

    expect(screen.getByText("Funk & Soul Jam")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Funk & Soul Jam/u })
    ).not.toBeInTheDocument();
  });
});
