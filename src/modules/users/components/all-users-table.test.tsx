import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { deleteUserAction } from "../actions";
import type { UserRecord } from "../types";
import { AllUsersTable } from "./all-users-table";

// The sortable headers build their links from the current URL.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin/users",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../actions", () => ({
  deleteUserAction: vi.fn().mockResolvedValue({ ok: true }),
  setUserRoleAction: vi.fn(),
}));

const person = (id: string, name: string): UserRecord => ({
  id,
  name,
  surname: "Nováková",
  email: `${id}@example.com`,
  role: "member",
  status: "APPROVED",
  createdAt: new Date("2026-01-01"),
  instrumentIds: [],
});

const USERS = [person("me", "Admin"), person("user-eva", "Eva")];

describe("AllUsersTable (ADM-2)", () => {
  it("offers Delete for others, not for the admin's own row", () => {
    render(
      <AllUsersTable
        users={USERS}
        currentUserId="me"
        labelledBy="x"
        sort={null}
        dir="asc"
      />
    );

    expect(
      screen.getByRole("button", { name: "Delete Eva Nováková" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Delete Admin Nováková" })
    ).not.toBeInTheDocument();
  });

  it("deletes only after the admin confirms", async () => {
    const user = userEvent.setup();
    render(
      <AllUsersTable
        users={USERS}
        currentUserId="me"
        labelledBy="x"
        sort={null}
        dir="asc"
      />
    );

    await user.click(
      screen.getByRole("button", { name: "Delete Eva Nováková" })
    );
    expect(deleteUserAction).not.toHaveBeenCalled();

    await user.click(
      await screen.findByRole("button", { name: "Delete account" })
    );
    expect(deleteUserAction).toHaveBeenCalledWith({ userId: "user-eva" });
  });
});
