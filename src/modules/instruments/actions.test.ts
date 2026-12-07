// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { updateProfileAction } from "@/modules/users/actions";
import {
  countPlayersByInstrument,
  getCurrentUser,
  getUserProfile,
} from "@/modules/users/server";
import type * as UsersServer from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { memberInstrument } from "@/server/db/schema";
import { SEED_VIEWER_ID } from "@/server/db/seed";
import { resetTestDb } from "@/server/db/test-db";

import {
  addInstrumentAction,
  renameInstrumentAction,
  setInstrumentActiveAction,
} from "./actions";
import { listInstruments } from "./server";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});
vi.mock("@/modules/users/server", async (importOriginal) => ({
  ...(await importOriginal<typeof UsersServer>()),
  getCurrentUser: vi.fn(),
}));

const ADMIN: CurrentUser = { id: SEED_VIEWER_ID, name: "Demo", role: "admin" };
const MANAGER: CurrentUser = {
  id: "user-tomas",
  name: "Tomáš",
  role: "manager",
};

const loggedInAs = (user: CurrentUser | undefined) =>
  vi.mocked(getCurrentUser).mockResolvedValue(user);

beforeEach(async () => {
  await resetTestDb(db);
  loggedInAs(ADMIN);
});
afterEach(() => {
  vi.clearAllMocks();
});

const named = async (name: string) => {
  const instruments = await listInstruments();
  return instruments.filter((i) => i.name === name);
};

describe("addInstrumentAction", () => {
  it("adds an active instrument", async () => {
    expect(
      await addInstrumentAction({ name: "Trumpet", quantityAvailable: 2 })
    ).toEqual({ ok: true });
    expect(await named("Trumpet")).toEqual([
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
    expect(await named("Trumpet")).toEqual([]);
  });
});

describe("an added instrument", () => {
  it("can be picked on a profile", async () => {
    await addInstrumentAction({ name: "Trumpet", quantityAvailable: 1 });
    const [trumpet] = await named("Trumpet");

    expect(
      await updateProfileAction({
        name: "Demo",
        surname: "Demovič",
        email: "demo@example.com",
        instrumentIds: [trumpet?.id],
      })
    ).toEqual({ ok: true });
    await expect(getUserProfile(SEED_VIEWER_ID)).resolves.toMatchObject({
      instrumentIds: [trumpet?.id],
    });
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
    expect(await named("BASS")).toHaveLength(1);
  });
});

describe("setInstrumentActiveAction", () => {
  it("is admin-only", async () => {
    loggedInAs(undefined);
    expect(
      await setInstrumentActiveAction({ id: "keys", active: false })
    ).toEqual({ ok: false, error: "Unauthorized" });
    const [keys] = await named("Keys");
    expect(keys?.active).toBe(true);
  });

  it("takes a removed instrument off every profile, pending ones too", async () => {
    await db
      .insert(memberInstrument)
      .values({ userId: "user-petra", instrumentId: "bass" });

    expect(
      await setInstrumentActiveAction({ id: "bass", active: false })
    ).toEqual({ ok: true });

    const [bass] = await named("Bass");
    expect(bass?.active).toBe(false);
    const players = await countPlayersByInstrument();
    expect(players.has("bass")).toBe(false);
    await expect(getUserProfile(SEED_VIEWER_ID)).resolves.toMatchObject({
      instrumentIds: ["guitar"],
    });
  });

  it("does not put a restored instrument back on profiles", async () => {
    await setInstrumentActiveAction({ id: "bass", active: false });
    expect(
      await setInstrumentActiveAction({ id: "bass", active: true })
    ).toEqual({ ok: true });

    const [bass] = await named("Bass");
    expect(bass?.active).toBe(true);
    const players = await countPlayersByInstrument();
    expect(players.has("bass")).toBe(false);
  });
});
