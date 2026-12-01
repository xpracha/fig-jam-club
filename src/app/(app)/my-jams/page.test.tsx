import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import MyJamsPage from "./page";

const confirm = async (user: ReturnType<typeof userEvent.setup>) => {
  const dialog = await screen.findByRole("alertdialog");
  await user.click(within(dialog).getByRole("button", { name: "Sign out" }));
};

describe("MyJamsPage", () => {
  it("lists the member's sessions with slots and queues", () => {
    render(<MyJamsPage />);

    const britpop = screen.getByRole("region", { name: "Britpop Night" });
    expect(within(britpop).getByText("2 slots")).toBeInTheDocument();
    expect(
      within(britpop).getByRole("button", {
        name: "Sign out: Wonderwall (Bass)",
      })
    ).toBeEnabled();

    const funk = screen.getByRole("region", { name: "Funk & Soul Jam" });
    expect(within(funk).getByText("1 slot")).toBeInTheDocument();
    expect(within(funk).getByText("Drums · Substitute #2")).toBeInTheDocument();
  });

  it("keeps the sign-up when the confirm dialog is cancelled", async () => {
    const user = userEvent.setup();
    render(<MyJamsPage />);

    await user.click(
      screen.getByRole("button", { name: "Sign out: Wonderwall (Bass)" })
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Are you sure?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.getByText("Wonderwall")).toBeInTheDocument();
  });

  it("removes a sign-up and drops the session once it is empty", async () => {
    const user = userEvent.setup();
    render(<MyJamsPage />);

    await user.click(
      screen.getByRole("button", { name: "Sign out: Wonderwall (Bass)" })
    );
    await confirm(user);
    expect(screen.queryByText("Wonderwall")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Britpop Night" })).getByText(
        "1 slot"
      )
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Sign out: Common People (Bass)" })
    );
    await confirm(user);
    expect(
      screen.queryByRole("region", { name: "Britpop Night" })
    ).not.toBeInTheDocument();
  });
});
