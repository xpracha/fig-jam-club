import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { removeSuggestionAction } from "../actions";
import { DeleteSuggestionButton, SuggestionMenu } from "./suggestion-actions";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../actions", () => ({ removeSuggestionAction: vi.fn() }));

const action = vi.mocked(removeSuggestionAction);

beforeEach(() => {
  action.mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.clearAllMocks();
});

describe("DeleteSuggestionButton", () => {
  it("deletes only after the author confirms (SONG-1)", async () => {
    const user = userEvent.setup();
    render(<DeleteSuggestionButton songId="7" title="Zombie" block={null} />);

    await user.click(screen.getByRole("button", { name: "Delete Zombie" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Delete “Zombie”?",
    });
    expect(action).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(action).toHaveBeenCalledWith({ songId: "7" }));
  });

  it("keeps the suggestion when the author cancels", async () => {
    const user = userEvent.setup();
    render(<DeleteSuggestionButton songId="7" title="Zombie" block={null} />);

    await user.click(screen.getByRole("button", { name: "Delete Zombie" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    );
    expect(action).not.toHaveBeenCalled();
  });
});

describe("SuggestionMenu", () => {
  it("removes only after the manager confirms (SONG-9)", async () => {
    const user = userEvent.setup();
    render(<SuggestionMenu songId="7" title="Zombie" removable />);

    await user.click(
      screen.getByRole("button", { name: "Actions for Zombie" })
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Remove suggestion" })
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "Delete “Zombie”?",
    });
    expect(action).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(action).toHaveBeenCalledWith({ songId: "7" }));
  });
});
