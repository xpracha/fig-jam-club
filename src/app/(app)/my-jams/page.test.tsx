import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import MyJamsPage from "./page";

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

  it("removes a sign-up and drops the session once it is empty", async () => {
    const user = userEvent.setup();
    render(<MyJamsPage />);

    await user.click(
      screen.getByRole("button", { name: "Sign out: Wonderwall (Bass)" })
    );
    expect(screen.queryByText("Wonderwall")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Britpop Night" })).getByText(
        "1 slot"
      )
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Sign out: Common People (Bass)" })
    );
    expect(
      screen.queryByRole("region", { name: "Britpop Night" })
    ).not.toBeInTheDocument();
  });
});
