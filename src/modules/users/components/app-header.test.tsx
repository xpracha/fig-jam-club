import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { getSignedInUser } from "@/modules/users/server";

import { UserMobileMenu } from "./app-header";

vi.mock("next/navigation", () => ({ usePathname: () => "/waiting" }));
vi.mock("@/modules/users/server", () => ({ getSignedInUser: vi.fn() }));
// The avatar menu's Log out calls a server action (server-only imports).
vi.mock("../actions", () => ({ signOutAction: vi.fn() }));

const openMenu = async () => {
  const user = userEvent.setup();
  render(await UserMobileMenu());
  await user.click(screen.getByRole("button", { name: "Open menu" }));
  return screen.findAllByRole("menuitem");
};

describe("UserMobileMenu", () => {
  it("tells a pending account it is waiting for approval instead of opening empty", async () => {
    vi.mocked(getSignedInUser).mockResolvedValue({
      id: "user-1",
      name: "Nina",
      status: "PENDING",
    });

    const items = await openMenu();

    expect(
      screen.getByRole("group", { name: "Waiting for approval" })
    ).toBeInTheDocument();
    expect(items.map((item) => item.textContent)).toEqual([
      "What happens next",
    ]);
    expect(items[0]).toHaveAttribute("href", "/waiting");
  });

  it("shows an approved member's links", async () => {
    vi.mocked(getSignedInUser).mockResolvedValue({
      id: "user-1",
      name: "Nina",
      role: "member",
      status: "APPROVED",
    });

    const items = await openMenu();

    expect(items.length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("group", { name: "Waiting for approval" })
    ).not.toBeInTheDocument();
  });

  it("offers Log in and Sign up to a signed-out visitor", async () => {
    vi.mocked(getSignedInUser).mockResolvedValue(undefined);

    const items = await openMenu();

    expect(items.map((item) => item.textContent)).toEqual([
      "Log in",
      "Sign up",
    ]);
  });
});
