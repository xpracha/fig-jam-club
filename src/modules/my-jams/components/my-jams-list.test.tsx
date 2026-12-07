import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { changeSlotAction } from "@/modules/sessions/actions";

import type { MyJam } from "../types";
import { MyJamsList } from "./my-jams-list";

vi.mock("@/modules/sessions/actions", () => ({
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

const signOutButton = (name: string) =>
  screen.getByRole("button", { name: `Sign out: ${name}` });

const confirm = async (user: ReturnType<typeof userEvent.setup>) => {
  const dialog = await screen.findByRole("alertdialog");
  await user.click(within(dialog).getByRole("button", { name: "Sign out" }));
};

beforeEach(() => {
  vi.mocked(changeSlotAction).mockReset().mockResolvedValue({ ok: true });
});

describe("MyJamsList", () => {
  it("lists the member's sessions with slots and queues", () => {
    render(<MyJamsList initialJams={JAMS} />);

    const britpop = screen.getByRole("region", { name: "Britpop Night" });
    expect(within(britpop).getByText("2 slots")).toBeInTheDocument();
    expect(signOutButton("Wonderwall (Bass)")).toBeEnabled();

    const funk = screen.getByRole("region", { name: "Funk & Soul Jam" });
    expect(within(funk).getByText("1 slot")).toBeInTheDocument();
    expect(within(funk).getByText("Drums · Substitute #2")).toBeInTheDocument();
  });

  it("can't sign out once sign-ups are closed", () => {
    render(<MyJamsList initialJams={JAMS} />);

    expect(signOutButton("Superstition (Keys)")).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Leave queue: September (Drums)" })
    ).toBeDisabled();
  });

  it("keeps the sign-up when the confirm dialog is cancelled", async () => {
    const user = userEvent.setup();
    render(<MyJamsList initialJams={JAMS} />);

    await user.click(signOutButton("Wonderwall (Bass)"));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Are you sure?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(changeSlotAction).not.toHaveBeenCalled();
    expect(screen.getByText("Wonderwall")).toBeInTheDocument();
  });

  it("signs out on the server and drops the session once it is empty", async () => {
    const user = userEvent.setup();
    render(<MyJamsList initialJams={JAMS} />);

    await user.click(signOutButton("Wonderwall (Bass)"));
    await confirm(user);
    expect(changeSlotAction).toHaveBeenCalledWith({
      kind: "signOut",
      sessionId: "britpop-night",
      itemId: "britpop-night-1",
      instrument: "Bass",
    });
    expect(
      await within(
        screen.getByRole("region", { name: "Britpop Night" })
      ).findByText("1 slot")
    ).toBeInTheDocument();
    expect(screen.queryByText("Wonderwall")).not.toBeInTheDocument();

    await user.click(signOutButton("Common People (Bass)"));
    await confirm(user);
    await vi.waitFor(() =>
      expect(
        screen.queryByRole("region", { name: "Britpop Night" })
      ).not.toBeInTheDocument()
    );
  });

  it("keeps the sign-up when the server refuses", async () => {
    vi.mocked(changeSlotAction).mockResolvedValue({
      ok: false,
      error: "Sign-ups for this session are closed",
    });
    const user = userEvent.setup();
    render(<MyJamsList initialJams={JAMS} />);

    await user.click(signOutButton("Wonderwall (Bass)"));
    await confirm(user);

    expect(changeSlotAction).toHaveBeenCalledOnce();
    expect(screen.getByText("Wonderwall")).toBeInTheDocument();
  });
});
