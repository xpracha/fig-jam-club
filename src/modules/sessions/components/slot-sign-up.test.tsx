import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { changeSlotAction } from "../actions";
import type { SignUpAccess } from "../lib/sign-up-access";
import type { SetlistItem, SetlistSlot } from "../types";
import { Setlist } from "./setlist";
import { SetlistSlotChip } from "./setlist-slot-chip";
import { SlotSignUpProvider } from "./slot-sign-up-provider";
import { SongCard } from "./song-card";
import { YourSlotsCard } from "./your-slots-card";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../actions", () => ({
  changeSlotAction: vi.fn(),
}));

const lucie = { id: "lucie", name: "Lucie", surname: "Pokorná" };
const tomas = { id: "tomas", name: "Tomáš", surname: "Kovář" };
const me = { id: "me", name: "Demo", surname: "Demovič", isViewer: true };

const slot = (
  instrument: string,
  players: SetlistSlot["players"],
  queue: SetlistSlot["queue"] = []
): SetlistSlot => ({ instrument, capacity: 1, players, queue });

const drums = slot("Drums", []);
const microphone = slot("Microphone", [lucie], [tomas, me]);
const bass = slot("Bass", [me]);
const guitar = slot("Guitar", [tomas]);
const slots = [drums, microphone, bass, guitar];

const wonderwall: SetlistItem = {
  id: "1",
  position: 1,
  song: { id: "1", title: "Wonderwall", artist: "Oasis" },
  slots,
};
const setlist = [wonderwall];

const renderWith = (access: SignUpAccess, ui: React.ReactNode) =>
  render(
    <SlotSignUpProvider sessionId="britpop-night" access={access}>
      {ui}
    </SlotSignUpProvider>
  );

const chip = (target: SetlistSlot, access: SignUpAccess = "allowed") =>
  renderWith(
    access,
    <SetlistSlotChip itemId="1" songTitle="Wonderwall" slot={target} />
  );

beforeEach(() => {
  vi.mocked(changeSlotAction).mockReset().mockResolvedValue({ ok: true });
});

describe("SetlistSlotChip", () => {
  it.each([
    ["Sign up: Drums", drums, "signUp"],
    ["Join queue: Guitar", guitar, "joinQueue"],
  ])("%s runs right away", async (name, target, kind) => {
    chip(target);

    await userEvent.click(screen.getByRole("button", { name }));

    expect(changeSlotAction).toHaveBeenCalledWith({
      kind,
      sessionId: "britpop-night",
      itemId: "1",
      instrument: target.instrument,
    });
  });

  it("shows a toast instead of the error page when the change fails", async () => {
    vi.mocked(changeSlotAction).mockRejectedValue(new Error("database busy"));
    chip(drums);

    await userEvent.click(
      screen.getByRole("button", { name: "Sign up: Drums" })
    );

    // The action settles inside a transition, after the click resolves.
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "The change couldn't be saved. Try again."
      );
    });
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Sign up: Drums" })
      ).toBeEnabled();
    });
  });

  it("asks before signing out, then signs out", async () => {
    chip(bass);

    await userEvent.click(
      screen.getByRole("button", { name: "Sign out: Bass" })
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      "You will be signed out of Wonderwall (Bass)."
    );
    expect(changeSlotAction).not.toHaveBeenCalled();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Sign out" })
    );
    expect(changeSlotAction).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "signOut", instrument: "Bass" })
    );
  });

  it("asks before leaving the queue and does nothing on cancel", async () => {
    chip(microphone);

    await userEvent.click(
      screen.getByRole("button", { name: "Leave queue: Microphone" })
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("lose your position #2");

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" })
    );
    expect(changeSlotAction).not.toHaveBeenCalled();
  });

  it.each(["signedOut", "closed"] as const)(
    "shows no button when access is %s",
    (access) => {
      chip(drums, access);

      expect(screen.queryByRole("button")).toBeNull();
    }
  );

  it("needs a SlotSignUpProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => null);

    expect(() =>
      render(<SetlistSlotChip itemId="1" songTitle="Wonderwall" slot={drums} />)
    ).toThrow("useSlotSignUp must be used inside <SlotSignUpProvider>");
  });
});

describe("YourSlotsCard", () => {
  it("lists the viewer's slots and queue spots, each with its action", () => {
    renderWith("allowed", <YourSlotsCard setlist={setlist} />);

    expect(
      screen.getByText("Microphone · Wonderwall · queue #2")
    ).toBeInTheDocument();
    expect(screen.getByText("Bass · Wonderwall")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Leave queue: Wonderwall (Microphone)",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign out: Wonderwall (Bass)" })
    ).toBeInTheDocument();
  });

  it("hides the actions once sign-ups are closed", () => {
    renderWith("closed", <YourSlotsCard setlist={setlist} />);

    expect(screen.getByText("Bass · Wonderwall")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Setlist", () => {
  it("invites visitors who aren't signed in to sign in", () => {
    renderWith("signedOut", <Setlist setlist={setlist} />);

    expect(
      screen.getByRole("link", { name: "Sign in to sign up" })
    ).toHaveAttribute("href", "/login");
  });

  it.each(["allowed", "closed"] as const)(
    "shows no sign-up notice when access is %s",
    (access) => {
      renderWith(access, <Setlist setlist={setlist} />);

      expect(
        screen.queryByText(/Sign in to sign up|isn't approved/u)
      ).toBeNull();
    }
  );
});

describe("SongCard", () => {
  it("disables the other instruments once the viewer is on the song", async () => {
    renderWith("allowed", <SongCard item={wonderwall} />);

    expect(
      screen.getByRole("button", { name: "Sign up: Drums" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Join queue: Guitar" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Leave queue: Microphone" })
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Sign out: Bass" })
    ).toBeEnabled();

    await userEvent.click(
      screen.getByRole("button", { name: "Sign up: Drums" })
    );
    expect(changeSlotAction).not.toHaveBeenCalled();
  });

  it("offers every instrument while the viewer isn't on the song", () => {
    const item: SetlistItem = {
      id: "2",
      position: 2,
      song: { id: "2", title: "Song 2", artist: "Blur" },
      slots: [slot("Drums", []), slot("Guitar", [tomas])],
    };
    renderWith("allowed", <SongCard item={item} />);

    expect(
      screen.getByRole("button", { name: "Sign up: Drums" })
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Join queue: Guitar" })
    ).toBeEnabled();
  });

  it("shows the song's cover when it has one", () => {
    const cover = "https://cdn.example.com/wonderwall.jpg";
    const { container } = renderWith(
      "allowed",
      <SongCard
        item={{ ...wonderwall, song: { ...wonderwall.song, coverUrl: cover } }}
      />
    );

    expect(container.querySelector("img")).toHaveAttribute("src", cover);
  });

  it("shows the placeholder when the song has no cover", () => {
    const { container } = renderWith("allowed", <SongCard item={wonderwall} />);

    expect(container.querySelector("img")).toBeNull();
  });
});
