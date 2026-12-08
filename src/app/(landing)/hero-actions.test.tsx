import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getAccess } from "@/modules/users/server";

import { CalendarLink, HeroActions } from "./hero-actions";

vi.mock("@/modules/users/server", () => ({ getAccess: vi.fn() }));

const links = () =>
  screen
    .queryAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);

describe("HeroActions (#108)", () => {
  it("sends an approved account to the sessions", async () => {
    vi.mocked(getAccess).mockResolvedValue("approved");
    render(await HeroActions());
    expect(links()).toEqual([["See upcoming sessions", "/sessions"]]);
  });

  it("sends a pending account to the waiting page", async () => {
    vi.mocked(getAccess).mockResolvedValue("pending");
    render(await HeroActions());
    expect(links()).toEqual([["Waiting for approval", "/waiting"]]);
  });

  it("offers a signed-out visitor to join or log in", async () => {
    vi.mocked(getAccess).mockResolvedValue("signedOut");
    render(await HeroActions());
    expect(links()).toEqual([
      ["Join the club", "/signup"],
      ["Log in", "/login"],
    ]);
  });
});

describe("CalendarLink (#108)", () => {
  it("links an approved account to the calendar", async () => {
    vi.mocked(getAccess).mockResolvedValue("approved");
    render(await CalendarLink());
    expect(links()).toEqual([["Open calendar →", "/sessions"]]);
  });

  it.each(["pending", "signedOut"] as const)(
    "is hidden from a %s visitor",
    async (access) => {
      vi.mocked(getAccess).mockResolvedValue(access);
      expect(await CalendarLink()).toBeNull();
    }
  );
});
