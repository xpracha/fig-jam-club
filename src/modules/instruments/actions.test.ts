import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";

import {
  addInstrumentAction,
  renameInstrumentAction,
  setInstrumentActiveAction,
} from "./actions";
import { MOCK_INSTRUMENTS } from "./mock";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/modules/users/server", () => ({ getCurrentUser: vi.fn() }));

const ADMIN: CurrentUser = { id: "mock", name: "Demo", role: "admin" };
const MANAGER: CurrentUser = {
  id: "user-tomas",
  name: "Tomáš",
  role: "manager",
};

const loggedInAs = (user: CurrentUser | undefined) =>
  vi.mocked(getCurrentUser).mockResolvedValue(user);

const original = MOCK_INSTRUMENTS.map((i) => ({ ...i }));
beforeEach(() => {
  loggedInAs(ADMIN);
});
afterEach(() => {
  MOCK_INSTRUMENTS.splice(
    0,
    MOCK_INSTRUMENTS.length,
    ...original.map((i) => ({ ...i }))
  );
  vi.clearAllMocks();
});

const named = (name: string) => MOCK_INSTRUMENTS.filter((i) => i.name === name);

describe("addInstrumentAction", () => {
  it("adds an active instrument", async () => {
    expect(
      await addInstrumentAction({ name: "Trumpet", quantityAvailable: 2 })
    ).toEqual({ ok: true });
    expect(named("Trumpet")).toEqual([
      expect.objectContaining({ active: true, quantityAvailable: 2 }),
    ]);
  });

  it("rejects a name that already exists, ignoring case", async () => {
    expect(
      await addInstrumentAction({ name: "gUiTaR", quantityAvailable: 1 })
    ).toEqual({
      ok: false,
      error: "An instrument with this name already exists",
    });
  });

  it("needs at least one piece", async () => {
    expect(
      await addInstrumentAction({ name: "Trumpet", quantityAvailable: 0 })
    ).toEqual({ ok: false, error: "Invalid input" });
  });

  it("is admin-only", async () => {
    loggedInAs(MANAGER);
    expect(
      await addInstrumentAction({ name: "Trumpet", quantityAvailable: 1 })
    ).toEqual({ ok: false, error: "Unauthorized" });
    expect(named("Trumpet")).toEqual([]);
  });
});

describe("renameInstrumentAction", () => {
  it("keeps names unique but allows the instrument's own name", async () => {
    expect(await renameInstrumentAction({ id: "bass", name: "Drums" })).toEqual(
      {
        ok: false,
        error: "An instrument with this name already exists",
      }
    );
    expect(await renameInstrumentAction({ id: "bass", name: "BASS" })).toEqual({
      ok: true,
    });
  });
});

describe("setInstrumentActiveAction", () => {
  it("is admin-only", async () => {
    loggedInAs(undefined);
    expect(
      await setInstrumentActiveAction({ id: "keys", active: false })
    ).toEqual({ ok: false, error: "Unauthorized" });
    expect(named("Keys")[0]?.active).toBe(true);
  });
});
