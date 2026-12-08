import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MobileMenu, MobileMenuGroup, MobileMenuLink } from "./mobile-menu";
import type { NavItem } from "./nav-items";

vi.mock("next/navigation", () => ({ usePathname: () => "/songs" }));

const ITEMS: NavItem[] = [
  { href: "/sessions", label: "Sessions" },
  { href: "/songs", label: "Songs" },
  { href: "/my-jams", label: "My jams" },
];

const renderMenu = () =>
  render(
    <MobileMenu items={ITEMS}>
      <MobileMenuLink href="/login">Log in</MobileMenuLink>
    </MobileMenu>
  );

describe("MobileMenu", () => {
  it("opens from the hamburger button with every item, the current page marked", async () => {
    const user = userEvent.setup();
    renderMenu();

    const button = screen.getByRole("button", { name: "Open menu" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);

    const links = await screen.findAllByRole("menuitem");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(links.map((link) => link.textContent)).toEqual([
      "Sessions",
      "Songs",
      "My jams",
      "Log in",
    ]);
    expect(screen.getByRole("menuitem", { name: "Songs" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(
      screen.getByRole("menuitem", { name: "Sessions" })
    ).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("menuitem", { name: "My jams" })).toHaveAttribute(
      "href",
      "/my-jams"
    );
  });

  it("closes on Esc and gives focus back to the button", async () => {
    const user = userEvent.setup();
    renderMenu();

    const button = screen.getByRole("button", { name: "Open menu" });
    await user.click(button);
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    );
    expect(button).toHaveFocus();
  });

  it("shows a labelled group of rows", async () => {
    const user = userEvent.setup();
    render(
      <MobileMenu items={[]}>
        <MobileMenuGroup label="Waiting for approval">
          <MobileMenuLink href="/waiting">What happens next</MobileMenuLink>
        </MobileMenuGroup>
      </MobileMenu>
    );

    await user.click(screen.getByRole("button", { name: "Open menu" }));

    const group = await screen.findByRole("group", {
      name: "Waiting for approval",
    });
    expect(group).toContainElement(
      screen.getByRole("menuitem", { name: "What happens next" })
    );
  });
});
