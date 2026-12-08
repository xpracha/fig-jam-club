import { render, screen, within } from "@testing-library/react";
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

  it("always shows the count of a one-place slot, the player below", () => {
    const { rerender } = render(<SlotChip instrument="Drums" />);
    expect(screen.getByText("0/1")).toBeInTheDocument();

    const long = { id: "x", name: "Maximilián", surname: "Šťastný" };
    rerender(<SlotChip instrument="Drums" players={[long]} />);
    expect(screen.getByText("1/1")).toBeInTheDocument();
    expect(screen.getByText("Drums")).toBeInTheDocument();
    expect(screen.getByTitle("Maximilián Šťastný")).toHaveTextContent(
      "Maximilián Š."
    );
  });

  it("offers to join the queue of a slot someone else plays", () => {
    render(
      <SlotChip
        instrument="Microphone"
        players={[lucie]}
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
        players={[lucie]}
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
        players={[me]}
        queue={[tomas]}
        onAction={vi.fn()}
      />
    );

    expect(screen.getByText("1 in queue")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign out: Bass" })
    ).toBeInTheDocument();
  });

  it("shows the button disabled when asked to", () => {
    render(
      <SlotChip instrument="Drums" onAction={vi.fn()} actionState="disabled" />
    );

    expect(
      screen.getByRole("button", { name: "Sign up: Drums" })
    ).toBeDisabled();
  });

  it("shows no button when the viewer can't sign up", () => {
    render(
      <SlotChip instrument="Microphone" players={[lucie]} queue={[tomas]} />
    );

    expect(screen.getByText("1 in queue")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says a free slot is empty even when the viewer can't sign up", () => {
    render(<SlotChip instrument="Drums" />);

    expect(screen.getByText("Nobody signed up yet")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  describe("with more than one place", () => {
    it("shows how many signed up instead of the players", () => {
      render(
        <SlotChip instrument="Guitar" capacity={3} players={[lucie, me]} />
      );

      expect(
        screen.getByRole("button", { name: "2/3 signed up" })
      ).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("Lucie P.")).toBeNull();
      expect(screen.getByText("1 place free")).toBeInTheDocument();
    });

    it("expands into the list of places, with the viewer marked", async () => {
      render(
        <SlotChip instrument="Guitar" capacity={3} players={[lucie, me]} />
      );

      await userEvent.click(
        screen.getByRole("button", { name: "2/3 signed up" })
      );

      const places = within(
        screen.getByRole("list", { name: "Guitar places" })
      );
      expect(
        places.getAllByRole("listitem").map((item) => item.textContent)
      ).toEqual(["Lucie P.", "Demo D. (you)", "Free"]);
      expect(
        screen.getByRole("button", { name: "2/3 signed up" })
      ).toHaveAttribute("aria-expanded", "true");
    });

    it("collapses again on a second click", async () => {
      render(<SlotChip instrument="Guitar" capacity={2} players={[lucie]} />);
      const toggle = screen.getByRole("button", { name: "1/2 signed up" });

      await userEvent.click(toggle);
      await userEvent.click(toggle);

      expect(screen.queryByRole("list", { name: "Guitar places" })).toBeNull();
    });

    it("lets the viewer sign up while places are free", () => {
      render(
        <SlotChip
          instrument="Guitar"
          capacity={2}
          players={[lucie]}
          onAction={vi.fn()}
        />
      );

      expect(
        screen.getByRole("button", { name: "Sign up: Guitar" })
      ).toBeInTheDocument();
    });

    it("offers the queue once every place is taken", () => {
      render(
        <SlotChip
          instrument="Guitar"
          capacity={2}
          players={[lucie, tomas]}
          onAction={vi.fn()}
        />
      );

      expect(screen.getByText("Nobody in the queue yet")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Join queue: Guitar" })
      ).toBeInTheDocument();
    });

    it("lets a viewer who plays sign out", () => {
      render(
        <SlotChip
          instrument="Guitar"
          capacity={2}
          players={[lucie, me]}
          onAction={vi.fn()}
        />
      );

      expect(
        screen.getByRole("button", { name: "Sign out: Guitar" })
      ).toBeInTheDocument();
    });
  });
});
