import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { SessionDetail } from "../types";
import { SessionHeader } from "./session-header";

const session: SessionDetail = {
  id: "britpop-night",
  title: "Britpop Night",
  startsAt: "2026-10-28T19:00:00+01:00",
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  status: "SIGNUPS_OPEN",
  theme: null,
  description: null,
  setlist: [],
};

describe("SessionHeader", () => {
  it("links to the editor when the viewer can edit", () => {
    render(<SessionHeader session={session} canEdit />);

    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/sessions/britpop-night/edit"
    );
  });

  it("hides the edit link from everyone else", () => {
    render(<SessionHeader session={session} />);

    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
  });
});
