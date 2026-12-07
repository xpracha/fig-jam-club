import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { authClient } from "@/lib/auth-client";

import { UserMenu } from "./user-menu";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock("@/lib/auth-client", () => ({
  authClient: { signOut: vi.fn(() => Promise.resolve({ error: null })) },
}));

describe("UserMenu", () => {
  it("opens from the avatar with Profile and Log out", async () => {
    const user = userEvent.setup();
    render(<UserMenu user={{ name: "Demo" }} />);

    await user.click(
      screen.getByRole("button", { name: "Account menu for Demo" })
    );

    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Profile",
      "Log out",
    ]);
    expect(screen.getByRole("menuitem", { name: "Profile" })).toHaveAttribute(
      "href",
      "/profile"
    );
  });

  it("logs out and goes to the home page", async () => {
    const user = userEvent.setup();
    render(<UserMenu user={{ name: "Demo" }} />);

    await user.click(
      screen.getByRole("button", { name: "Account menu for Demo" })
    );
    await user.click(await screen.findByRole("menuitem", { name: "Log out" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
    expect(authClient.signOut).toHaveBeenCalled();
    expect(refresh).toHaveBeenCalled();
  });

  it("opens from the keyboard and closes on Esc", async () => {
    const user = userEvent.setup();
    render(<UserMenu user={{ name: "Demo" }} />);

    await user.tab();
    const trigger = screen.getByRole("button", {
      name: "Account menu for Demo",
    });
    expect(trigger).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    );
    expect(trigger).toHaveFocus();
  });
});
