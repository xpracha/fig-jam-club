import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { editSuggestionAction, removeSuggestionAction } from "../actions";
import { DeleteSuggestionButton, SuggestionMenu } from "./suggestion-actions";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../actions", () => ({
  removeSuggestionAction: vi.fn(),
  editSuggestionAction: vi.fn(),
}));

const action = vi.mocked(removeSuggestionAction);
const editAction = vi.mocked(editSuggestionAction);

beforeEach(() => {
  action.mockResolvedValue({ ok: true });
  editAction.mockResolvedValue({ ok: true });
});

// A song added by hand, and one found in the music catalog.
const MANUAL_SONG = {
  id: "7",
  title: "Zombie",
  artist: "The Cranberries",
  genre: "Rock",
  link: null,
  fromCatalog: false,
};
const CATALOG_SONG = { ...MANUAL_SONG, fromCatalog: true };
const GENRES = ["Pop", "Rock"];

// openEditDialog — opens the menu and picks "Edit suggestion"
const openEditDialog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: "Actions for Zombie" }));
  await user.click(
    await screen.findByRole("menuitem", { name: "Edit suggestion" })
  );
  return screen.findByRole("dialog", { name: "Edit “Zombie”" });
};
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
    render(<SuggestionMenu song={MANUAL_SONG} genres={GENRES} removable />);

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

  it("edits a song added by hand (SONG-9)", async () => {
    const user = userEvent.setup();
    render(<SuggestionMenu song={MANUAL_SONG} genres={GENRES} removable />);

    const dialog = await openEditDialog(user);
    const title = within(dialog).getByLabelText("Song title");
    expect(title).toHaveValue("Zombie");
    await user.clear(title);
    await user.type(title, "Zombie (live)");
    await user.type(
      within(dialog).getByLabelText("Link (optional)"),
      "https://example.com/zombie"
    );
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(editAction).toHaveBeenCalledWith({
        songId: "7",
        title: "Zombie (live)",
        artist: "The Cranberries",
        genre: "Rock",
        link: "https://example.com/zombie",
      })
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  });

  it("checks the fields before saving", async () => {
    const user = userEvent.setup();
    render(<SuggestionMenu song={MANUAL_SONG} genres={GENRES} removable />);

    const dialog = await openEditDialog(user);
    await user.clear(within(dialog).getByLabelText("Song title"));
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(
      await within(dialog).findByText("Title is required")
    ).toBeInTheDocument();
    expect(editAction).not.toHaveBeenCalled();
  });

  it("keeps the dialog open when the server refuses", async () => {
    editAction.mockResolvedValue({ ok: false, error: "Nope" });
    const user = userEvent.setup();
    render(<SuggestionMenu song={MANUAL_SONG} genres={GENRES} removable />);

    const dialog = await openEditDialog(user);
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(editAction).toHaveBeenCalled());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("locks the title and artist of a music catalog song", async () => {
    const user = userEvent.setup();
    render(<SuggestionMenu song={CATALOG_SONG} genres={GENRES} removable />);

    const dialog = await openEditDialog(user);
    expect(within(dialog).getByLabelText("Song title")).toBeDisabled();
    expect(within(dialog).getByLabelText("Artist")).toBeDisabled();
    expect(
      within(dialog).queryByLabelText("Link (optional)")
    ).not.toBeInTheDocument();
  });
});
