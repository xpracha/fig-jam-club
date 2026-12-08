import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  removeClubInstrumentAction,
  setClubInstrumentQuantityAction,
} from "../actions";
import type { ClubInstrument } from "../types";
import { ClubInventory } from "./club-inventory";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../actions", () => ({
  addClubInstrumentAction: vi.fn(),
  removeClubInstrumentAction: vi.fn(),
  setClubInstrumentQuantityAction: vi.fn(),
}));

const remove = vi.mocked(removeClubInstrumentAction);
const setQuantity = vi.mocked(setClubInstrumentQuantityAction);

const GUITAR: ClubInstrument = {
  id: "inv-guitar",
  categoryId: "guitar",
  name: "Guitar",
  active: true,
  quantity: 2,
};

const renderInventory = () => {
  const user = userEvent.setup();
  render(<ClubInventory items={[GUITAR]} categories={[]} />);
  return user;
};

beforeEach(() => {
  remove.mockResolvedValue({ ok: true });
  setQuantity.mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.clearAllMocks();
});

describe("ClubInstrumentRow", () => {
  it("removes the item after the admin confirms", async () => {
    const user = renderInventory();

    await user.click(
      screen.getByRole("button", { name: "Remove Guitar from the inventory" })
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "Remove Guitar from the inventory?",
    });
    expect(dialog).toHaveTextContent(
      "Profiles, sessions and slots keep Guitar"
    );
    expect(remove).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() =>
      expect(remove).toHaveBeenCalledWith({ id: "inv-guitar" })
    );
  });

  it("changes the quantity", async () => {
    const user = renderInventory();

    await user.click(
      screen.getByRole("button", { name: "Change quantity of Guitar" })
    );
    const input = screen.getByLabelText("How many Guitar the club owns");
    await user.clear(input);
    await user.type(input, "4");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(setQuantity).toHaveBeenCalledWith({
        id: "inv-guitar",
        quantity: 4,
      })
    );
  });

  it("does not save a quantity below 1", async () => {
    const user = renderInventory();

    await user.click(
      screen.getByRole("button", { name: "Change quantity of Guitar" })
    );
    const input = screen.getByLabelText("How many Guitar the club owns");
    await user.clear(input);
    await user.type(input, "0");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("The club needs at least 1")
    ).toBeInTheDocument();
    expect(setQuantity).not.toHaveBeenCalled();
  });
});
