// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { updateProfileAction } from "@/modules/users/actions";
import {
  countPlayersByCategory,
  getCurrentUser,
  getSignedInUser,
  getUserProfile,
  removeCategoryFromProfiles,
} from "@/modules/users/server";
import type * as UsersServer from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { memberInstrument } from "@/server/db/schema";
import { SEED_VIEWER_ID } from "@/server/db/seed";
import { resetTestDb } from "@/server/db/test-db";

import {
  addCategoryAction,
  addClubInstrumentAction,
  removeClubInstrumentAction,
  renameCategoryAction,
  setCategoryActiveAction,
  setClubInstrumentQuantityAction,
} from "./actions";
import { listCategories, listClubInstruments } from "./server";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});
vi.mock("@/modules/users/server", async (importOriginal) => {
  const actual = await importOriginal<typeof UsersServer>();
  return {
    ...actual,
    getCurrentUser: vi.fn(),
    getSignedInUser: vi.fn(),
    // Real by default; one test makes it fail.
    removeCategoryFromProfiles: vi.fn(actual.removeCategoryFromProfiles),
  };
});

const ADMIN: CurrentUser = { id: SEED_VIEWER_ID, name: "Demo", role: "admin" };
const MANAGER: CurrentUser = {
  id: "user-tomas",
  name: "Tomáš",
  role: "manager",
};

const loggedInAs = (user: CurrentUser | undefined) => {
  vi.mocked(getCurrentUser).mockResolvedValue(user);
  vi.mocked(getSignedInUser).mockResolvedValue(
    user && { ...user, status: "APPROVED" }
  );
};

beforeEach(async () => {
  await resetTestDb(db);
  loggedInAs(ADMIN);
});
afterEach(() => {
  vi.clearAllMocks();
});

const named = async (name: string) => {
  const instruments = await listCategories();
  return instruments.filter((i) => i.name === name);
};

describe("addCategoryAction", () => {
  it("adds an active instrument", async () => {
    expect(await addCategoryAction({ name: "Trumpet" })).toEqual({
      ok: true,
    });
    expect(await named("Trumpet")).toEqual([
      expect.objectContaining({ active: true }),
    ]);
  });

  it("rejects a name that already exists, ignoring case", async () => {
    expect(await addCategoryAction({ name: "gUiTaR" })).toEqual({
      ok: false,
      error: "An instrument with this name already exists",
    });
  });

  it("needs a name", async () => {
    expect(await addCategoryAction({ name: "  " })).toEqual({
      ok: false,
      error: "Invalid input",
    });
  });

  it("is admin-only", async () => {
    loggedInAs(MANAGER);
    expect(await addCategoryAction({ name: "Trumpet" })).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    expect(await named("Trumpet")).toEqual([]);
  });
});

describe("an added instrument", () => {
  it("can be picked on a profile", async () => {
    await addCategoryAction({ name: "Trumpet" });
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

describe("renameCategoryAction", () => {
  it("keeps names unique but allows the instrument's own name", async () => {
    expect(await renameCategoryAction({ id: "bass", name: "Drums" })).toEqual({
      ok: false,
      error: "An instrument with this name already exists",
    });
    expect(await renameCategoryAction({ id: "bass", name: "BASS" })).toEqual({
      ok: true,
    });
    expect(await named("BASS")).toHaveLength(1);
  });
});

describe("setCategoryActiveAction", () => {
  it("is admin-only", async () => {
    loggedInAs(undefined);
    expect(
      await setCategoryActiveAction({ id: "keys", active: false })
    ).toEqual({ ok: false, error: "Unauthorized" });
    const [keys] = await named("Keys");
    expect(keys?.active).toBe(true);
  });

  it("takes a removed instrument off every profile, pending ones too", async () => {
    await db
      .insert(memberInstrument)
      .values({ userId: "user-petra", categoryId: "bass" });

    expect(
      await setCategoryActiveAction({ id: "bass", active: false })
    ).toEqual({ ok: true });

    const [bass] = await named("Bass");
    expect(bass?.active).toBe(false);
    const players = await countPlayersByCategory();
    expect(players.has("bass")).toBe(false);
    await expect(getUserProfile(SEED_VIEWER_ID)).resolves.toMatchObject({
      instrumentIds: ["guitar"],
    });
  });

  it("keeps the instrument active when taking it off profiles fails (NFR-3)", async () => {
    vi.mocked(removeCategoryFromProfiles).mockRejectedValueOnce(
      new Error("disk I/O error")
    );

    await expect(
      setCategoryActiveAction({ id: "bass", active: false })
    ).rejects.toThrow("disk I/O error");

    const [bass] = await named("Bass");
    expect(bass?.active).toBe(true);
    const players = await countPlayersByCategory();
    expect(players.has("bass")).toBe(true);
  });

  it("does not put a restored instrument back on profiles", async () => {
    await setCategoryActiveAction({ id: "bass", active: false });
    expect(await setCategoryActiveAction({ id: "bass", active: true })).toEqual(
      { ok: true }
    );

    const [bass] = await named("Bass");
    expect(bass?.active).toBe(true);
    const players = await countPlayersByCategory();
    expect(players.has("bass")).toBe(false);
  });
});

const inventoryItem = async (categoryId: string) => {
  const items = await listClubInstruments();
  return items.find((item) => item.categoryId === categoryId);
};

describe("addClubInstrumentAction", () => {
  it("adds a category to the inventory with a quantity", async () => {
    expect(
      await addClubInstrumentAction({ categoryId: "sax", quantity: 2 })
    ).toEqual({ ok: true });
    await expect(inventoryItem("sax")).resolves.toMatchObject({
      name: "Saxophone",
      quantity: 2,
    });
  });

  it("takes each category at most once", async () => {
    expect(
      await addClubInstrumentAction({ categoryId: "guitar", quantity: 1 })
    ).toEqual({
      ok: false,
      error: "This instrument is already in the inventory",
      fieldErrors: {
        categoryId: "This instrument is already in the inventory",
      },
    });
    await expect(inventoryItem("guitar")).resolves.toMatchObject({
      quantity: 2,
    });
  });

  it.each([0, -1, 1.5])("refuses a quantity of %d", async (quantity) => {
    await expect(
      addClubInstrumentAction({ categoryId: "sax", quantity })
    ).resolves.toMatchObject({
      ok: false,
      fieldErrors: { quantity: expect.any(String) },
    });
    expect(await inventoryItem("sax")).toBeUndefined();
  });

  it("only takes active categories", async () => {
    await setCategoryActiveAction({ id: "sax", active: false });
    await expect(
      addClubInstrumentAction({ categoryId: "sax", quantity: 1 })
    ).resolves.toMatchObject({
      ok: false,
      fieldErrors: { categoryId: "Pick an instrument from the list" },
    });
    await expect(
      addClubInstrumentAction({ categoryId: "theremin", quantity: 1 })
    ).resolves.toMatchObject({ ok: false });
  });

  it("is admin-only", async () => {
    loggedInAs(MANAGER);
    expect(
      await addClubInstrumentAction({ categoryId: "sax", quantity: 1 })
    ).toEqual({ ok: false, error: "Unauthorized" });
    expect(await inventoryItem("sax")).toBeUndefined();
  });
});

describe("setClubInstrumentQuantityAction", () => {
  it("changes the quantity", async () => {
    const guitar = await inventoryItem("guitar");
    expect(
      await setClubInstrumentQuantityAction({ id: guitar?.id, quantity: 5 })
    ).toEqual({ ok: true });
    await expect(inventoryItem("guitar")).resolves.toMatchObject({
      quantity: 5,
    });
  });

  it("refuses a quantity below 1", async () => {
    const guitar = await inventoryItem("guitar");
    await expect(
      setClubInstrumentQuantityAction({ id: guitar?.id, quantity: 0 })
    ).resolves.toMatchObject({
      ok: false,
      fieldErrors: { quantity: expect.any(String) },
    });
    await expect(inventoryItem("guitar")).resolves.toMatchObject({
      quantity: 2,
    });
  });

  it("is admin-only", async () => {
    loggedInAs(MANAGER);
    const guitar = await inventoryItem("guitar");
    expect(
      await setClubInstrumentQuantityAction({ id: guitar?.id, quantity: 5 })
    ).toEqual({ ok: false, error: "Unauthorized" });
  });
});

describe("removeClubInstrumentAction", () => {
  it("removes only the inventory row: profiles and slots keep the category", async () => {
    const [categoriesBefore, playersBefore] = await Promise.all([
      listCategories(),
      countPlayersByCategory(),
    ]);
    const bass = await inventoryItem("bass");

    expect(await removeClubInstrumentAction({ id: bass?.id })).toEqual({
      ok: true,
    });

    expect(await inventoryItem("bass")).toBeUndefined();
    expect(await listCategories()).toEqual(categoriesBefore);
    expect(await countPlayersByCategory()).toEqual(playersBefore);
    await expect(getUserProfile(SEED_VIEWER_ID)).resolves.toMatchObject({
      instrumentIds: expect.arrayContaining(["bass"]),
    });
  });

  it("is admin-only", async () => {
    loggedInAs(undefined);
    const bass = await inventoryItem("bass");
    expect(await removeClubInstrumentAction({ id: bass?.id })).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    expect(await inventoryItem("bass")).toBeDefined();
  });

  it("refuses an unknown item", async () => {
    expect(await removeClubInstrumentAction({ id: "nothing" })).toEqual({
      ok: false,
      error: "This instrument is not in the inventory",
    });
  });
});
