import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SlotChip } from "./slot-chip";

const lucie = { id: "lucie", name: "Lucie", surname: "Pokorná" };
const tomas = { id: "tomas", name: "Tomáš", surname: "Kovář" };
const me = { id: "me", name: "Demo", surname: "Demovič", isViewer: true };

describe("SlotChip", () => {
  it("offers to sign up for a free slot", async () => {
    const onAction = vi.fn();
    render(<SlotChip instrument="Drums" onAction={onAction} />);

    expect(screen.getByText("Free")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Sign up: Drums" })
    );
    expect(onAction).toHaveBeenCalledOnce();
  });

  it("offers to join the queue of a slot someone else plays", () => {
    render(
      <SlotChip
        instrument="Microphone"
        player={lucie}
        queue={[tomas]}
        onAction={vi.fn()}
      />
    );

    expect(screen.getByText("1 in queue")).toBeInTheDocument();
    expect(screen.queryByText("Tomáš K.")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Join queue: Microphone" })
    ).toBeInTheDocument();
  });

  it("shows the viewer's place in the queue and lets them leave", () => {
    render(
      <SlotChip
        instrument="Microphone"
        player={lucie}
        queue={[tomas, me]}
        onAction={vi.fn()}
      />
    );

    expect(screen.getByText("1 ahead of you")).toBeInTheDocument();
    expect(screen.getByText("You · #2")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Leave queue: Microphone" })
    ).toBeInTheDocument();
  });

  it("lets the viewer sign out of a slot they play", () => {
    render(
      <SlotChip
        instrument="Bass"
        player={me}
        queue={[tomas]}
        onAction={vi.fn()}
      />
    );

    expect(screen.getByText("1 in queue")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign out: Bass" })
    ).toBeInTheDocument();
  });

  it("shows no button when the viewer can't sign up", () => {
    render(<SlotChip instrument="Microphone" player={lucie} queue={[tomas]} />);

    expect(screen.getByText("1 in queue")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says a free slot is empty even when the viewer can't sign up", () => {
    render(<SlotChip instrument="Drums" />);

    expect(screen.getByText("Nobody signed up yet")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
