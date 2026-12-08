import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  changeListenerAction,
  changeSlotAction,
} from "@/modules/sessions/actions";

import type { MyJam } from "../types";
import { MyJamsList } from "./my-jams-list";

vi.mock("@/modules/sessions/actions", () => ({
  changeListenerAction: vi.fn(),
  changeSlotAction: vi.fn(),
}));

const JAMS: MyJam[] = [
  {
    id: "britpop-night",
    title: "Britpop Night",
    startsAt: "2026-12-09T18:00:00.000Z",
    venue: "FI MUNI, Room A217",
    venueShort: "A217",
    status: "SIGNUPS_OPEN",
    signups: [
      {
        id: "s1",
        itemId: "britpop-night-1",
        songTitle: "Wonderwall",
        artist: "Oasis",
        instrument: "Bass",
        status: "playing",
      },
      {
        id: "s2",
        itemId: "britpop-night-2",
        songTitle: "Common People",
        artist: "Pulp",
        instrument: "Bass",
        status: "playing",
      },
    ],
  },
  {
    id: "funk-soul-jam",
    title: "Funk & Soul Jam",
    startsAt: "2026-12-23T18:00:00.000Z",
    venue: "FI MUNI, Room A217",
    venueShort: "A217",
    status: "SIGNUPS_CLOSED",
    signups: [
      {
        id: "s3",
        itemId: "funk-soul-jam-1",
        songTitle: "Superstition",
        artist: "Stevie Wonder",
        instrument: "Keys",
        status: "playing",
      },
      {
        id: "s4",
        itemId: "funk-soul-jam-2",
        songTitle: "September",
        artist: "Earth, Wind & Fire",
        instrument: "Drums",
        status: "substitute",
        queuePosition: 2,
      },
    ],
  },
];

const withoutWonderwall = JAMS.map((jam) => ({
  ...jam,
  signups: jam.signups.filter((signup) => signup.id !== "s1"),
}));

const signOutButton = (name: string) =>
  screen.getByRole("button", { name: `Sign out: ${name}` });

const confirm = async (
  user: ReturnType<typeof userEvent.setup>,
  action = "Sign out"
) => {
  const dialog = await screen.findByRole("alertdialog");
  await user.click(within(dialog).getByRole("button", { name: action }));
};

const LISTENING: MyJam = {
  id: "acoustic-warm-up",
  title: "Acoustic Warm-up",
  startsAt: "2026-12-09T16:00:00.000Z",
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  status: "SIGNUPS_OPEN",
  signups: [],
  listener: { status: "waitlisted", position: 2 },
};

beforeEach(() => {
  vi.mocked(changeSlotAction).mockReset().mockResolvedValue({ ok: true });
  vi.mocked(changeListenerAction).mockReset().mockResolvedValue({ ok: true });
});

describe("MyJamsList", () => {
  it("lists the member's sessions with slots and queues", () => {
    render(<MyJamsList jams={JAMS} />);

    const britpop = screen.getByRole("region", { name: "Britpop Night" });
    expect(within(britpop).getByText("2 slots")).toBeInTheDocument();
    expect(signOutButton("Wonderwall (Bass)")).toBeEnabled();

    const funk = screen.getByRole("region", { name: "Funk & Soul Jam" });
    expect(within(funk).getByText("1 slot")).toBeInTheDocument();
    expect(within(funk).getByText("Drums · Substitute #2")).toBeInTheDocument();
  });

  it("can't sign out once sign-ups are closed", () => {
    render(<MyJamsList jams={JAMS} />);

    expect(signOutButton("Superstition (Keys)")).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Leave queue: September (Drums)" })
    ).toBeDisabled();
  });

  it("keeps the sign-up when the confirm dialog is cancelled", async () => {
    const user = userEvent.setup();
    render(<MyJamsList jams={JAMS} />);

    await user.click(signOutButton("Wonderwall (Bass)"));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Are you sure?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(changeSlotAction).not.toHaveBeenCalled();
    expect(screen.getByText("Wonderwall")).toBeInTheDocument();
  });

  it("hides the sign-up at once and keeps it hidden once the server agrees", async () => {
    const { promise, resolve } = Promise.withResolvers<{ ok: true }>();
    vi.mocked(changeSlotAction).mockReturnValue(promise);
    const user = userEvent.setup();
    const { rerender } = render(<MyJamsList jams={JAMS} />);

    await user.click(signOutButton("Wonderwall (Bass)"));
    await confirm(user);
    expect(changeSlotAction).toHaveBeenCalledWith({
      kind: "signOut",
      sessionId: "britpop-night",
      itemId: "britpop-night-1",
      instrument: "Bass",
    });
    // Hidden while the server is still saving.
    await vi.waitFor(() =>
      expect(screen.queryByText("Wonderwall")).not.toBeInTheDocument()
    );
    expect(
      within(screen.getByRole("region", { name: "Britpop Night" })).getByText(
        "1 slot"
      )
    ).toBeInTheDocument();

    // The action revalidates /my-jams: the page sends the list without it.
    rerender(<MyJamsList jams={withoutWonderwall} />);
    resolve({ ok: true });
    await vi.waitFor(() => expect(changeSlotAction).toHaveBeenCalledOnce());
    expect(screen.queryByText("Wonderwall")).not.toBeInTheDocument();
  });

  it("hides several sign-outs saved at the same time, dropping an empty session", async () => {
    // Both requests stay in flight, so both rows are hidden only optimistically.
    const { promise, resolve } = Promise.withResolvers<{ ok: true }>();
    vi.mocked(changeSlotAction).mockReturnValue(promise);
    const user = userEvent.setup();
    render(<MyJamsList jams={JAMS} />);

    await user.click(signOutButton("Wonderwall (Bass)"));
    await confirm(user);
    await user.click(
      await screen.findByRole("button", {
        name: "Sign out: Common People (Bass)",
      })
    );
    await confirm(user);

    expect(changeSlotAction).toHaveBeenCalledTimes(2);
    await vi.waitFor(() =>
      expect(
        screen.queryByRole("region", { name: "Britpop Night" })
      ).not.toBeInTheDocument()
    );
    expect(
      screen.getByRole("region", { name: "Funk & Soul Jam" })
    ).toBeInTheDocument();
    // React entangles pending actions across tests, so let them finish.
    resolve({ ok: true });
  });

  it("shows the server's fresh list when the page revalidates", () => {
    const { rerender } = render(<MyJamsList jams={JAMS} />);
    // A freed place went to the member (SIGN-3): the queue entry is a slot now.
    const promoted = JAMS.map((jam) => ({
      ...jam,
      signups: jam.signups.map((signup) =>
        signup.id === "s4"
          ? { ...signup, status: "playing" as const, queuePosition: undefined }
          : signup
      ),
    }));
    rerender(<MyJamsList jams={promoted} />);

    const funk = screen.getByRole("region", { name: "Funk & Soul Jam" });
    expect(within(funk).getByText("2 slots")).toBeInTheDocument();
    expect(
      within(funk).queryByText("Drums · Substitute #2")
    ).not.toBeInTheDocument();
  });

  it("keeps the sign-up when the server refuses", async () => {
    vi.mocked(changeSlotAction).mockResolvedValue({
      ok: false,
      error: "Sign-ups for this session are closed",
    });
    const user = userEvent.setup();
    render(<MyJamsList jams={JAMS} />);

    await user.click(signOutButton("Wonderwall (Bass)"));
    await confirm(user);

    expect(changeSlotAction).toHaveBeenCalledOnce();
    // Back once the refused action ends.
    expect(await screen.findByText("Wonderwall")).toBeInTheDocument();
  });

  it("shows a session the member comes to listen to", () => {
    render(<MyJamsList jams={[LISTENING, ...JAMS]} />);

    const acoustic = screen.getByRole("region", { name: "Acoustic Warm-up" });
    expect(
      within(acoustic).getByText("You're #2 on the listener waitlist")
    ).toBeInTheDocument();
    expect(within(acoustic).queryByText(/slots?$/u)).not.toBeInTheDocument();
  });

  it("gives up the listener place, hiding the session at once", async () => {
    const { promise, resolve } = Promise.withResolvers<{ ok: true }>();
    vi.mocked(changeListenerAction).mockReturnValue(promise);
    const user = userEvent.setup();
    render(
      <MyJamsList
        jams={[{ ...LISTENING, listener: { status: "attending" } }, ...JAMS]}
      />
    );

    await user.click(
      screen.getByRole("button", { name: "Not coming: Acoustic Warm-up" })
    );
    await confirm(user, "Not coming");

    expect(changeListenerAction).toHaveBeenCalledWith({
      kind: "leave",
      sessionId: "acoustic-warm-up",
    });
    expect(changeSlotAction).not.toHaveBeenCalled();
    await vi.waitFor(() =>
      expect(
        screen.queryByRole("region", { name: "Acoustic Warm-up" })
      ).not.toBeInTheDocument()
    );
    // React entangles pending actions across tests, so let it finish.
    resolve({ ok: true });
  });

  it("can't leave the listener waitlist once sign-ups are closed", () => {
    render(<MyJamsList jams={[{ ...LISTENING, status: "SIGNUPS_CLOSED" }]} />);

    expect(
      screen.getByRole("button", { name: "Leave waitlist: Acoustic Warm-up" })
    ).toBeDisabled();
  });
});
