import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createQueryWrapper,
  stubCatalogSearch,
} from "@/modules/songs/catalog/testing";
import { SEED_INSTRUMENTS } from "@/server/db/seed";

import {
  changeSessionStateAction,
  createSessionAction,
  updateSessionAction,
} from "../../actions";
import { MOCK_AGENDA, MOCK_EDITABLE_SESSIONS } from "../../editor-mock";
import type { SessionFormInput } from "../../schemas";
import type { EditableSession } from "../../types";
import { SessionEditor } from "./session-editor";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

// The state each action leads to; the real action asks the database.
const NEXT_STATE = {
  publish: "SIGNUPS_OPEN",
  closeSignups: "SIGNUPS_CLOSED",
  reopenSignups: "SIGNUPS_OPEN",
  finish: "FINISHED",
  cancel: "CANCELLED",
} as const;

vi.mock("../../actions", () => ({
  createSessionAction: vi.fn(),
  updateSessionAction: vi.fn(),
  changeSessionStateAction: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createSessionAction).mockResolvedValue({ ok: true, id: "s-new" });
  vi.mocked(updateSessionAction).mockImplementation((id) =>
    Promise.resolve({ ok: true, id: id as string })
  );
  vi.mocked(changeSessionStateAction).mockImplementation((input) =>
    Promise.resolve({
      ok: true,
      state: NEXT_STATE[(input as { action: keyof typeof NEXT_STATE }).action],
    })
  );
});

const [DRAFT, PUBLISHED] = MOCK_EDITABLE_SESSIONS as [
  EditableSession,
  EditableSession,
];

const INSTRUMENTS = SEED_INSTRUMENTS.map((i) => ({ ...i, slotCount: 0 }));

const renderEditor = (session: EditableSession = DRAFT) => {
  const user = userEvent.setup();
  render(
    <SessionEditor
      session={session}
      instruments={INSTRUMENTS}
      agenda={MOCK_AGENDA}
      genres={["Funk", "Soul"]}
    />,
    { wrapper: createQueryWrapper() }
  );
  return user;
};

beforeEach(() => {
  stubCatalogSearch();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// openAddSong — opens the Add song dialog, on the given tab
const openAddSong = async (
  user: ReturnType<typeof userEvent.setup>,
  tab?: string
) => {
  await user.click(screen.getByRole("button", { name: "Add song" }));
  const dialog = await screen.findByRole("dialog", { name: "Add a song" });
  if (tab) {
    await user.click(within(dialog).getByRole("tab", { name: tab }));
  }
  return dialog;
};

// closeDialog — closes the open dialog with Escape
const closeDialog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.keyboard("{Escape}");
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  );
};

const setlistTitles = () =>
  [...screen.getByRole("list", { name: "Setlist" }).children].map(
    (li) => li.querySelector(".type-heading-sm")?.textContent
  );

describe("SessionEditor", () => {
  it("shows the session with draft actions", () => {
    renderEditor();

    expect(screen.getByLabelText("Title")).toHaveValue("Funk & Soul Jam");
    expect(
      screen.getByRole("spinbutton", { name: "Listener capacity" })
    ).toHaveValue(40);
    expect(screen.queryByText(/Room A217 holds/u)).not.toBeInTheDocument();
    expect(screen.getByText("Draft · visible to managers only")).toBeVisible();
    expect(screen.getByRole("button", { name: "Delete draft" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Publish session" })
    ).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Finish session" })
    ).not.toBeInTheDocument();
    expect(setlistTitles()).toEqual([
      "Superstition",
      "September",
      "Ain't No Sunshine",
    ]);
  });

  it("gives a song added to the setlist no slots", async () => {
    const user = renderEditor();

    await openAddSong(user);
    await user.click(
      screen.getByRole("button", { name: "Add Le Freak by Chic" })
    );

    await closeDialog(user);
    expect(
      screen.queryByRole("list", { name: "Slots for Le Freak" })
    ).not.toBeInTheDocument();
    expect(screen.getByText("No slots yet")).toBeVisible();
  });

  it("closes the add-slot dialog on Cancel without adding a slot", async () => {
    const user = renderEditor();

    await user.click(
      screen.getByRole("button", { name: "Add slot to Superstition" })
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: "Save" }));
    const values = vi.mocked(updateSessionAction).mock.lastCall?.[1] as
      | SessionFormInput
      | undefined;
    const superstition = values?.setlist.find(
      (item) => item.title === "Superstition"
    );
    expect(superstition?.slots).toEqual(
      DRAFT.setlist.find((item) => item.title === "Superstition")?.slots
    );
  });

  it("adds a slot from the dialog, offering only active instruments the song lacks", async () => {
    const user = renderEditor();

    await user.click(
      screen.getByRole("button", { name: "Add slot to Superstition" })
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("combobox", { name: "Instrument" })
    );
    const optionElements = await screen.findAllByRole("option");
    const options = optionElements.map((option) => option.textContent);
    expect(options).toContain("Saxophone");
    expect(options).not.toContain("Vocals");
    expect(options).not.toContain("Violin");

    await user.click(screen.getByRole("option", { name: "Saxophone" }));
    await user.click(within(dialog).getByRole("button", { name: "Increase" }));
    await user.click(within(dialog).getByRole("button", { name: "Add slot" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(updateSessionAction).toHaveBeenCalledWith(
      DRAFT.id,
      expect.objectContaining({
        setlist: expect.arrayContaining([
          expect.objectContaining({
            title: "Superstition",
            slots: expect.arrayContaining([{ categoryId: "sax", capacity: 2 }]),
          }),
        ]),
      })
    );
  });

  it("changes a slot's capacity and removes a slot", async () => {
    const user = renderEditor();

    await user.click(
      within(
        screen.getByRole("group", { name: "Vocals capacity in Superstition" })
      ).getByRole("button", { name: "Increase" })
    );
    await user.click(
      screen.getByRole("button", {
        name: "Remove Drums slot from Superstition",
      })
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(updateSessionAction).toHaveBeenCalledWith(
      DRAFT.id,
      expect.objectContaining({
        setlist: expect.arrayContaining([
          expect.objectContaining({
            title: "Superstition",
            slots: [
              { categoryId: "vocals", capacity: 2 },
              { categoryId: "guitar", capacity: 1 },
              { categoryId: "bass", capacity: 1 },
              { categoryId: "keys", capacity: 1 },
            ],
          }),
        ]),
      })
    );
  });

  it("keeps a removed instrument's slot, which can be removed but not added again", async () => {
    const user = renderEditor({
      ...DRAFT,
      setlist: [
        {
          id: "song-superstition",
          title: "Superstition",
          artist: "Stevie Wonder",
          slots: [
            { categoryId: "vocals", capacity: 1 },
            { categoryId: "violin", capacity: 1 },
          ],
        },
      ],
    });

    expect(screen.getByText("(removed)")).toBeVisible();
    await user.click(
      screen.getByRole("button", {
        name: "Remove Violin slot from Superstition",
      })
    );
    await user.click(
      screen.getByRole("button", { name: "Add slot to Superstition" })
    );

    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("combobox", { name: "Instrument" })
    );
    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).not.toContain("Violin");
  });

  it("adds slots to all songs, keeping the slots a song already has", async () => {
    const user = renderEditor();

    await user.click(
      screen.getByRole("button", { name: "Add slots to all songs" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).queryByRole("checkbox", { name: "Violin" })
    ).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("checkbox", { name: "Keys" }));
    await user.click(
      within(
        within(dialog).getByRole("group", { name: "Keys capacity" })
      ).getByRole("button", { name: "Increase" })
    );
    await user.click(
      within(dialog).getByRole("checkbox", { name: "Saxophone" })
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Add to all songs" })
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    const values = vi.mocked(updateSessionAction).mock.lastCall?.[1] as
      | SessionFormInput
      | undefined;
    const slotsOf = (title: string) =>
      values?.setlist.find((item) => item.title === title)?.slots;
    expect(slotsOf("Superstition")).toEqual([
      { categoryId: "vocals", capacity: 1 },
      { categoryId: "guitar", capacity: 1 },
      { categoryId: "bass", capacity: 1 },
      { categoryId: "drums", capacity: 1 },
      { categoryId: "keys", capacity: 1 },
      { categoryId: "sax", capacity: 1 },
    ]);
    expect(slotsOf("Ain't No Sunshine")).toEqual([
      { categoryId: "vocals", capacity: 1 },
      { categoryId: "guitar", capacity: 1 },
      { categoryId: "bass", capacity: 1 },
      { categoryId: "keys", capacity: 2 },
      { categoryId: "sax", capacity: 1 },
    ]);
  });

  it("adds, reorders and removes setlist songs", async () => {
    const user = renderEditor();

    const dialog = await openAddSong(user);
    // Superstition is already on the setlist, Le Freak is not.
    expect(
      within(dialog).queryByRole("button", {
        name: "Add Superstition by Stevie Wonder",
      })
    ).not.toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("button", { name: "Add Le Freak by Chic" })
    );
    // The dialog stays open for the next song; the added one is marked.
    expect(within(dialog).getAllByText("Added")).toHaveLength(4);
    await user.click(
      within(dialog).getByRole("button", { name: "Add Kiss by Prince" })
    );
    await closeDialog(user);
    expect(setlistTitles()).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: "Remove Kiss" }));
    expect(setlistTitles().at(-1)).toBe("Le Freak");

    await user.click(screen.getByRole("button", { name: "Move Le Freak up" }));
    expect(setlistTitles()).toEqual([
      "Superstition",
      "September",
      "Le Freak",
      "Ain't No Sunshine",
    ]);

    await user.click(screen.getByRole("button", { name: "Remove September" }));
    expect(setlistTitles()).toEqual([
      "Superstition",
      "Le Freak",
      "Ain't No Sunshine",
    ]);
  });

  it("adds a song found on Deezer and one entered manually", async () => {
    const user = renderEditor();

    await openAddSong(user, "Search Deezer");
    await user.type(
      screen.getByRole("searchbox", { name: "Search Deezer" }),
      "get lucky"
    );
    await user.click(
      await screen.findByRole("button", { name: "Add Get Lucky by Daft Punk" })
    );

    await user.click(screen.getByRole("tab", { name: "Add manually" }));
    await user.click(screen.getByRole("button", { name: "Add to setlist" }));
    expect(screen.getByText("Title is required")).toBeVisible();

    await user.type(screen.getByLabelText("Song title"), "Our Own Jam");
    await user.type(screen.getByLabelText("Artist"), "FI-g House Band");
    await user.click(screen.getByRole("button", { name: "Add to setlist" }));
    await closeDialog(user);

    expect(setlistTitles().slice(-2)).toEqual(["Get Lucky", "Our Own Jam"]);
  });

  it("does not add a setlist song again from Deezer", async () => {
    const user = renderEditor();

    await openAddSong(user, "Search Deezer");
    await user.type(
      screen.getByRole("searchbox", { name: "Search Deezer" }),
      "superstition"
    );

    expect(
      await screen.findByRole("button", {
        name: "Add Superstition by Jeff Beck",
      })
    ).toBeEnabled();
    // Superstition came from the agenda; the Deezer track is the same song.
    expect(
      screen.queryByRole("button", {
        name: "Add Superstition by Stevie Wonder",
      })
    ).not.toBeInTheDocument();
  });

  it("refuses a manual song already on the setlist with a toast", async () => {
    const error = vi.spyOn(toast, "error");
    const user = renderEditor();

    await openAddSong(user, "Add manually");
    await user.type(screen.getByLabelText("Song title"), "superstition");
    await user.type(screen.getByLabelText("Artist"), "Stevie Wonder");
    await user.click(screen.getByRole("button", { name: "Add to setlist" }));

    expect(error).toHaveBeenCalledWith(
      "superstition is already on the setlist"
    );
    // Not added: the form keeps what was typed.
    expect(screen.getByLabelText("Song title")).toHaveValue("superstition");
    await closeDialog(user);
    expect(
      setlistTitles().filter((title) => /superstition/iu.test(title ?? ""))
    ).toHaveLength(1);
  });

  it("adds a manual song with a genre, refusing an invalid link", async () => {
    const user = renderEditor();
    const add = () =>
      user.click(screen.getByRole("button", { name: "Add to setlist" }));

    await openAddSong(user, "Add manually");
    await user.type(screen.getByLabelText("Song title"), "Our Own Jam");
    await user.type(screen.getByLabelText("Artist"), "FI-g House Band");
    await user.click(
      screen.getByRole("combobox", { name: "Genre (optional)" })
    );
    await user.click(await screen.findByRole("option", { name: "Funk" }));
    await user.type(screen.getByLabelText("Link (optional)"), "not-a-link");
    await add();

    expect(screen.getByText("Enter a full link, e.g. https://…")).toBeVisible();
    // Not added: the form keeps what was typed.
    expect(screen.getByLabelText("Song title")).toHaveValue("Our Own Jam");

    await user.clear(screen.getByLabelText("Link (optional)"));
    await user.type(
      screen.getByLabelText("Link (optional)"),
      "https://example.com/jam"
    );
    await add();
    await closeDialog(user);

    const setlist = screen.getByRole("list", { name: "Setlist" });
    const row = within(setlist).getByText("Our Own Jam").closest("li");
    expect(row).toHaveTextContent("FI-g House Band · Funk");
  });

  it("brings the genre of a Deezer track to the setlist", async () => {
    const user = renderEditor();

    await openAddSong(user, "Search Deezer");
    await user.type(
      screen.getByRole("searchbox", { name: "Search Deezer" }),
      "lovely day"
    );
    await user.click(
      await screen.findByRole("button", {
        name: "Add Lovely Day by Bill Withers",
      })
    );
    await closeDialog(user);

    const setlist = screen.getByRole("list", { name: "Setlist" });
    const row = within(setlist).getByText("Lovely Day").closest("li");
    expect(row).toHaveTextContent("Bill Withers · Soul");
  });

  it("pages the song agenda, 10 songs a page", async () => {
    const agenda = Array.from({ length: 12 }, (_, i) => ({
      id: `song-${i + 1}`,
      title: `Song ${i + 1}`,
      artist: "Band",
      votes: 20 - i,
    }));
    const user = userEvent.setup();
    render(
      <SessionEditor
        session={{ ...DRAFT, setlist: [] }}
        instruments={INSTRUMENTS}
        agenda={agenda}
      />,
      { wrapper: createQueryWrapper() }
    );

    const dialog = await openAddSong(user);
    expect(within(dialog).getByText("Song 10")).toBeVisible();
    expect(within(dialog).queryByText("Song 11")).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Page 2" }));
    expect(within(dialog).getByText("Song 11")).toBeVisible();
    expect(within(dialog).queryByText("Song 1")).not.toBeInTheDocument();
  });

  it("edits a song's key and tempo", async () => {
    const user = renderEditor();

    await user.click(screen.getByRole("button", { name: "Edit Superstition" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Key")).toHaveValue("C#m");
    await user.clear(within(dialog).getByLabelText("Key"));
    await user.type(within(dialog).getByLabelText("Key"), "Ebm");
    await user.clear(within(dialog).getByLabelText("Tempo (BPM)"));
    await user.type(within(dialog).getByLabelText("Tempo (BPM)"), "fast");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));
    expect(within(dialog).getByText("Enter a whole number")).toBeVisible();

    await user.clear(within(dialog).getByLabelText("Tempo (BPM)"));
    await user.type(within(dialog).getByLabelText("Tempo (BPM)"), "104");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));

    const row = within(screen.getByRole("list", { name: "Setlist" }))
      .getByText("Superstition")
      .closest("li");
    expect(row).toHaveTextContent("Key Ebm · 104 BPM");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(updateSessionAction).toHaveBeenCalledWith(
      DRAFT.id,
      expect.objectContaining({
        setlist: expect.arrayContaining([
          expect.objectContaining({
            title: "Superstition",
            songKey: "Ebm",
            bpm: 104,
          }),
        ]),
      })
    );
  });

  it("sets the listener capacity on the Listeners card", async () => {
    const user = renderEditor();
    const listeners = screen.getByRole("group", { name: "Listener capacity" });

    await user.click(
      within(listeners).getByRole("button", { name: "Increase" })
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(updateSessionAction).toHaveBeenCalledWith(
      DRAFT.id,
      expect.objectContaining({ listenerCapacity: 41 })
    );
  });

  it("shows who attends and who waits on a published session", () => {
    renderEditor(PUBLISHED);

    const card = screen
      .getByRole("heading", { name: "Listeners" })
      .closest("[data-slot=card]");
    expect(card).toHaveTextContent("40 attending · 3 on the waitlist");
  });

  it("asks before a save that signs people out, listing who", async () => {
    const user = renderEditor(PUBLISHED);

    await user.click(screen.getByRole("button", { name: "Remove Wonderwall" }));
    const listeners = screen.getByRole("group", { name: "Listener capacity" });
    await user.click(
      within(listeners).getByRole("button", { name: "Decrease" })
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("2 players and 1 listener");
    expect(updateSessionAction).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole("button", { name: "Save and sign out" })
    );
    await waitFor(() => expect(updateSessionAction).toHaveBeenCalled());
  });

  it("does not save when the sign-out is not confirmed", async () => {
    const user = renderEditor(PUBLISHED);

    await user.click(screen.getByRole("button", { name: "Remove Wonderwall" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Keep editing" })
    );

    expect(updateSessionAction).not.toHaveBeenCalled();
  });

  it("saves at once when nobody is signed out", async () => {
    const user = renderEditor(PUBLISHED);

    await user.click(
      screen.getByRole("button", { name: "Remove Common People" })
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(updateSessionAction).toHaveBeenCalled();
  });

  it("does not publish an invalid session", async () => {
    const user = renderEditor();

    await user.clear(screen.getByLabelText("Title"));
    await user.click(screen.getByRole("button", { name: "Publish session" }));

    expect(await screen.findByText("Title is required")).toBeVisible();
    expect(screen.getByLabelText("Title")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    expect(screen.getByText("Draft · visible to managers only")).toBeVisible();
  });

  it("publishes a valid draft and offers the next transitions", async () => {
    const user = renderEditor();

    await user.click(screen.getByRole("button", { name: "Publish session" }));

    expect(await screen.findByText("Published · sign-ups open")).toBeVisible();
    // The buttons come back once the transition ends.
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Close sign-ups" })
      ).toBeEnabled();
    });
    expect(
      screen.getByRole("button", { name: "Cancel session" })
    ).toBeEnabled();
  });

  it("locks the editor once the session is finished", async () => {
    const user = renderEditor(PUBLISHED);

    await user.click(screen.getByRole("button", { name: "Close sign-ups" }));
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Reopen sign-ups" })
      ).toBeEnabled();
    });

    // The mocked session started in October, so it can be finished.
    await user.click(screen.getByRole("button", { name: "Finish session" }));

    expect(screen.getByText("Finished")).toBeVisible();
    expect(screen.getByText(/can no longer be edited/u)).toBeVisible();
    expect(screen.getByLabelText("Title")).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Save" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Wonderwall" })
    ).toBeDisabled();
  });

  it("takes a state changed elsewhere when the page is shown again", () => {
    const props = {
      instruments: INSTRUMENTS,
      agenda: MOCK_AGENDA,
      genres: ["Funk", "Soul"],
    };
    // Next keeps the visited editor (Activity) and gives it fresh props.
    const { rerender } = render(
      <SessionEditor session={PUBLISHED} {...props} />,
      { wrapper: createQueryWrapper() }
    );
    expect(screen.getByLabelText("Title")).toBeEnabled();

    rerender(
      <SessionEditor session={{ ...PUBLISHED, state: "FINISHED" }} {...props} />
    );

    expect(screen.getByText(/can no longer be edited/u)).toBeVisible();
    expect(screen.getByLabelText("Title")).toBeDisabled();
  });

  it("refuses to finish a session that has not started yet", async () => {
    const user = renderEditor({ ...PUBLISHED, startsAt: "2099-01-06T19:00" });

    await user.click(screen.getByRole("button", { name: "Finish session" }));

    // Business rule 9: still published and editable.
    expect(screen.getByText("Published · sign-ups open")).toBeVisible();
    expect(screen.getByLabelText("Title")).toBeEnabled();
  });

  it("checks the saved start time, not an unsaved one, before finishing", async () => {
    const user = renderEditor({ ...PUBLISHED, startsAt: "2099-01-06T19:00" });

    // Typed but not saved: the session still starts in the future.
    fireEvent.change(screen.getByLabelText("Date and time"), {
      target: { value: "2020-01-01T19:00" },
    });
    await user.click(screen.getByRole("button", { name: "Finish session" }));

    expect(screen.getByText("Published · sign-ups open")).toBeVisible();
    expect(screen.queryByText("Finished")).not.toBeInTheDocument();
  });

  it("saves the session on the server", async () => {
    const user = renderEditor();

    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Funk Night");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(updateSessionAction).toHaveBeenCalledWith(
      DRAFT.id,
      expect.objectContaining({ title: "Funk Night" })
    );
  });

  it("shows field errors the server sends back", async () => {
    vi.mocked(updateSessionAction).mockResolvedValue({
      ok: false,
      error: "Check the highlighted fields",
      fieldErrors: { venue: "Venue is required" },
    });
    const user = renderEditor();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Venue is required")).toBeVisible();
  });

  it("keeps the form and shows a toast when saving fails unexpectedly", async () => {
    vi.mocked(updateSessionAction).mockRejectedValue(new Error("network down"));
    const user = renderEditor();

    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Funk Night");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "The session couldn't be saved. Try again."
      );
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Title")).toHaveValue("Funk Night");
  });

  it("marks the listener capacity invalid when the server rejects it", async () => {
    vi.mocked(updateSessionAction).mockResolvedValue({
      ok: false,
      error: "Check the highlighted fields",
      fieldErrors: { listenerCapacity: "Too many listeners for the room" },
    });
    const user = renderEditor();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("Too many listeners for the room")
    ).toBeVisible();
    // The visible label names the number, and the number is marked invalid.
    expect(
      screen.getByLabelText("Listener capacity", { selector: "input" })
    ).toHaveAttribute("aria-invalid", "true");
  });

  it("creates a new session and opens it in the editor", async () => {
    const user = renderEditor({ ...DRAFT, id: null });

    expect(screen.getByRole("heading", { name: "New session" })).toBeVisible();
    // Nothing to publish or delete until it's saved.
    expect(
      screen.queryByRole("button", { name: "Publish session" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Delete draft" })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(createSessionAction).toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith("/sessions/s-new/edit");
  });

  it("enables the buttons again when the change fails", async () => {
    vi.mocked(changeSessionStateAction).mockRejectedValue(
      new Error("network down")
    );
    const user = renderEditor(PUBLISHED);

    await user.click(screen.getByRole("button", { name: "Close sign-ups" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Close sign-ups" })
      ).toBeEnabled();
    });
    expect(screen.getByText("Published · sign-ups open")).toBeVisible();
  });

  it("deletes a draft only after confirming", async () => {
    vi.mocked(changeSessionStateAction).mockResolvedValue({
      ok: true,
      state: null,
    });
    const user = renderEditor();

    await user.click(screen.getByRole("button", { name: "Delete draft" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Delete this draft?")).toBeVisible();
    // Base UI moves the focus once the dialog has opened.
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Keep draft" })
      ).toHaveFocus()
    );

    await user.click(
      within(dialog).getByRole("button", { name: "Delete draft" })
    );

    expect(changeSessionStateAction).toHaveBeenCalledWith({
      id: DRAFT.id,
      action: "cancel",
    });
    expect(router.push).toHaveBeenCalledWith("/my-sessions");
  });

  it("keeps the draft when the dialog is dismissed", async () => {
    const user = renderEditor();

    await user.click(screen.getByRole("button", { name: "Delete draft" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Keep draft" })
    );

    expect(changeSessionStateAction).not.toHaveBeenCalled();
    expect(screen.getByText("Draft · visible to managers only")).toBeVisible();
  });

  it("cancels a published session after confirming", async () => {
    const user = renderEditor(PUBLISHED);

    await user.click(screen.getByRole("button", { name: "Cancel session" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText(`Cancel ${PUBLISHED.title}?`)
    ).toBeVisible();
    expect(within(dialog).getByText(/notified by email/u)).toBeVisible();
    // Base UI moves the focus once the dialog has opened.
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Keep session" })
      ).toHaveFocus()
    );

    await user.click(
      within(dialog).getByRole("button", { name: "Cancel session" })
    );

    expect(await screen.findByText("Cancelled")).toBeVisible();
    expect(screen.getByLabelText("Title")).toBeDisabled();
  });

  it("keeps a published session when the dialog is dismissed with Escape", async () => {
    const user = renderEditor(PUBLISHED);

    await user.click(screen.getByRole("button", { name: "Cancel session" }));
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");

    expect(changeSessionStateAction).not.toHaveBeenCalled();
    expect(screen.getByText("Published · sign-ups open")).toBeVisible();
  });
});
