import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateProfileAction } from "../actions";
import { ProfileForm } from "./profile-form";

vi.mock("../actions", () => ({ updateProfileAction: vi.fn() }));

const INSTRUMENTS = [
  { id: "guitar", name: "Guitar" },
  { id: "drums", name: "Drums" },
  { id: "vocals", name: "Vocals" },
];

const renderForm = () =>
  render(
    <ProfileForm
      defaultValues={{
        name: "Jana",
        surname: "Nováková",
        email: "jana@example.com",
        instrumentIds: ["guitar"],
      }}
      instruments={INSTRUMENTS}
    />
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(updateProfileAction).mockResolvedValue({ ok: true });
});

describe("ProfileForm", () => {
  it("shows the instruments the member plays as pressed toggles", () => {
    renderForm();

    const group = screen.getByRole("group", { name: "Instruments I play" });

    expect(
      within(group).getByRole("button", { name: "Guitar" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(group).getByRole("button", { name: "Drums" })
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("saves the toggled instruments", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: "Guitar" }));
    await user.click(screen.getByRole("button", { name: "Drums" }));
    await user.click(screen.getByRole("button", { name: "Vocals" }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(updateProfileAction).toHaveBeenCalledWith(
        expect.objectContaining({ instrumentIds: ["drums", "vocals"] })
      )
    );
  });

  it("shows the server's values when the page is shown again, keeping edits", async () => {
    const user = userEvent.setup();
    const values = {
      name: "Jana",
      surname: "Nováková",
      email: "jana@example.com",
      instrumentIds: ["guitar", "drums"],
    };
    // Next keeps the visited form (Activity) and gives it fresh props.
    const { rerender } = render(
      <ProfileForm defaultValues={values} instruments={INSTRUMENTS} />
    );
    await user.clear(screen.getByLabelText("Surname"));
    await user.type(screen.getByLabelText("Surname"), "Edited");

    // An admin hid Drums: it was removed from every profile (INST-2).
    rerender(
      <ProfileForm
        defaultValues={{ ...values, instrumentIds: ["guitar"] }}
        instruments={INSTRUMENTS.filter((i) => i.id !== "drums")}
      />
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Guitar" })).toHaveAttribute(
        "aria-pressed",
        "true"
      )
    );
    expect(
      screen.queryByRole("button", { name: "Drums" })
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Surname")).toHaveValue("Edited");
  });
});
