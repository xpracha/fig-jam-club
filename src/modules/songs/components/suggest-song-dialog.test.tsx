import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { suggestSongAction } from "../actions";
import { createQueryWrapper, stubCatalogSearch } from "../catalog/testing";
import type { SongState } from "../types";
import { SuggestSongDialog } from "./suggest-song-dialog";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../actions", () => ({ suggestSongAction: vi.fn() }));

const action = vi.mocked(suggestSongAction);

// "Superstition" by Stevie Wonder is on an upcoming setlist; "Mr. Brightside"
// was played.
const TRACK_STATES: Record<string, SongState> = {
  "2505668": { tab: "on-setlist" },
  "2947340": {
    tab: "played",
    lastPlayed: {
      id: "indie-classics",
      title: "Indie Classics",
      startsAt: "2026-10-07T19:00:00+02:00",
    },
  },
};

const openDialog = async () => {
  const user = userEvent.setup();
  render(
    <SuggestSongDialog trackStates={TRACK_STATES} genres={["Funk", "Rock"]} />,
    { wrapper: createQueryWrapper() }
  );
  await user.click(screen.getByRole("button", { name: "Suggest a song" }));
  const dialog = await screen.findByRole("dialog", { name: "Suggest a song" });
  return { user, dialog };
};

const openManualTab = async () => {
  const opened = await openDialog();
  await opened.user.click(
    within(opened.dialog).getByRole("tab", { name: "Add manually" })
  );
  return opened;
};

beforeEach(() => {
  action.mockResolvedValue({ ok: true });
  stubCatalogSearch();
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("SuggestSongDialog", () => {
  it("marks catalog tracks already on a setlist (SONG-3, SONG-6)", async () => {
    const { user, dialog } = await openDialog();

    await user.type(
      within(dialog).getByRole("searchbox", { name: "Search Deezer" }),
      "superstition"
    );

    // The search runs once typing stops.
    expect(
      await within(dialog).findByRole("button", {
        name: "Suggest Superstition by Jeff Beck",
      })
    ).toBeEnabled();
    const results = within(dialog).getByRole("list", {
      name: "Search results",
    });
    const [stevie] = within(results).getAllByRole("listitem");
    expect(stevie).toHaveTextContent("Stevie Wonder · Talking Book");
    expect(stevie).toHaveTextContent("On setlist");
  });

  it("offers a played track again, with when it was played", async () => {
    const { user, dialog } = await openDialog();

    await user.type(
      within(dialog).getByRole("searchbox", { name: "Search Deezer" }),
      "brightside"
    );

    const button = await within(dialog).findByRole("button", {
      name: "Suggest again Mr. Brightside by The Killers",
    });
    expect(button).toBeEnabled();
    expect(button.closest("li")).toHaveTextContent(
      "The Killers · Hot Fuss · Played Oct 7, 2026"
    );
  });

  it("suggests a catalog track by its id and closes", async () => {
    const { user, dialog } = await openDialog();

    await user.type(
      within(dialog).getByRole("searchbox", { name: "Search Deezer" }),
      "jeff beck"
    );
    await user.click(
      await within(dialog).findByRole("button", {
        name: "Suggest Superstition by Jeff Beck",
      })
    );

    expect(action).toHaveBeenCalledWith({
      source: "catalog",
      externalId: "1067039",
    });
    expect(toast.success).toHaveBeenCalledWith("Suggested “Superstition”");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("points to the manual form when the search fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 502 })))
    );
    const { user, dialog } = await openDialog();

    await user.type(
      within(dialog).getByRole("searchbox", { name: "Search Deezer" }),
      "superstition"
    );

    expect(
      await within(dialog).findByText(
        "Deezer can’t be searched right now. Add the song manually instead."
      )
    ).toBeVisible();
  });

  it("validates the manual form", async () => {
    const { user, dialog } = await openManualTab();
    const submit = within(dialog).getByRole("button", { name: "Suggest song" });

    await user.click(submit);
    expect(within(dialog).getByText("Title is required")).toBeVisible();
    expect(within(dialog).getByText("Artist is required")).toBeVisible();

    await user.type(within(dialog).getByLabelText("Song title"), "Our Own Jam");
    await user.type(within(dialog).getByLabelText("Artist"), "FI-g House Band");
    await user.type(
      within(dialog).getByLabelText("Link (optional)"),
      "example.com"
    );
    await user.click(submit);

    expect(
      within(dialog).getByText("Enter a full link, e.g. https://…")
    ).toBeVisible();
    expect(action).not.toHaveBeenCalled();
  });

  it("suggests a manual song with a genre and a link (SONG-2)", async () => {
    const { user, dialog } = await openManualTab();

    await user.type(within(dialog).getByLabelText("Song title"), "Our Own Jam");
    await user.type(within(dialog).getByLabelText("Artist"), "FI-g House Band");
    await user.type(
      within(dialog).getByLabelText("Link (optional)"),
      "https://example.com/jam"
    );
    await user.click(
      within(dialog).getByRole("combobox", { name: "Genre (optional)" })
    );
    await user.click(await screen.findByRole("option", { name: "Funk" }));
    await user.click(
      within(dialog).getByRole("button", { name: "Suggest song" })
    );

    expect(action).toHaveBeenCalledWith({
      source: "manual",
      title: "Our Own Jam",
      artist: "FI-g House Band",
      link: "https://example.com/jam",
      genre: "Funk",
    });
  });

  it("keeps the form open and offers the existing song on a duplicate", async () => {
    action.mockResolvedValue({
      ok: false,
      error: "“Valerie” is already in the song agenda",
      existingHref: "/songs?tab=played&q=Valerie",
    });
    const { user, dialog } = await openManualTab();

    await user.type(within(dialog).getByLabelText("Song title"), "Valerie");
    await user.type(within(dialog).getByLabelText("Artist"), "Amy Winehouse");
    await user.click(
      within(dialog).getByRole("button", { name: "Suggest song" })
    );

    expect(toast.error).toHaveBeenCalledWith(
      "“Valerie” is already in the song agenda",
      expect.objectContaining({
        action: expect.objectContaining({ label: "Show it" }),
      })
    );
    expect(within(dialog).getByLabelText("Song title")).toHaveValue("Valerie");

    // "Show it" in the toast goes to the existing song.
    const showIt = vi.mocked(toast.error).mock.calls[0]?.[1]?.action;
    if (!(showIt && typeof showIt === "object" && "onClick" in showIt)) {
      throw new Error("The toast has no “Show it” action");
    }
    showIt.onClick({} as Parameters<typeof showIt.onClick>[0]);
    expect(push).toHaveBeenCalledWith("/songs?tab=played&q=Valerie");
  });
});
