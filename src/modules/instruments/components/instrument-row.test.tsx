import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setInstrumentActiveAction } from "../actions";
import type { InventoryInstrument } from "../types";
import { InstrumentsTable } from "./instruments-table";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../actions", () => ({
  setInstrumentActiveAction: vi.fn(),
  renameInstrumentAction: vi.fn(),
}));

const action = vi.mocked(setInstrumentActiveAction);

const BASS: InventoryInstrument = {
  id: "bass",
  name: "Bass",
  active: true,
  quantityAvailable: 1,
  slotCount: 20,
  playerCount: 3,
};

const renderTable = (instrument: InventoryInstrument = BASS) => {
  const user = userEvent.setup();
  render(<InstrumentsTable instruments={[instrument]} labelledBy="t" />);
  return user;
};

const openRemoveDialog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: "Remove Bass" }));
  return screen.findByRole("alertdialog", { name: "Remove Bass?" });
};

beforeEach(() => {
  action.mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.clearAllMocks();
});

describe("InstrumentRow", () => {
  it("warns how many profiles lose the instrument before removing it", async () => {
    const user = renderTable();

    const dialog = await openRemoveDialog(user);
    expect(dialog).toHaveTextContent("3 people have Bass on their profile.");
    expect(dialog).toHaveTextContent("restoring it later won't put it back");
    expect(action).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() =>
      expect(action).toHaveBeenCalledWith({ id: "bass", active: false })
    );
  });

  it("keeps the instrument when the admin cancels", async () => {
    const user = renderTable();

    const dialog = await openRemoveDialog(user);
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    );
    expect(action).not.toHaveBeenCalled();
  });

  it("skips the profile warning when nobody plays it", async () => {
    const user = renderTable({ ...BASS, playerCount: 0 });

    const dialog = await openRemoveDialog(user);
    expect(dialog).toHaveTextContent("0 people have Bass on their profile.");
    expect(dialog).not.toHaveTextContent("takes it off their profiles");
  });
});
