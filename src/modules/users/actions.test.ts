import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { updateProfileAction } from "./actions";
import { MOCK_USERS } from "./mock";
import { getCurrentUser } from "./server";
import type * as UsersServer from "./server";
import type { CurrentUser, UserRecord } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("./server", async (importOriginal) => ({
  ...(await importOriginal<typeof UsersServer>()),
  getCurrentUser: vi.fn(),
}));

const DEMO: CurrentUser = { id: "mock", name: "Demo", role: "admin" };

const loggedInAs = (user: CurrentUser | undefined) =>
  vi.mocked(getCurrentUser).mockResolvedValue(user);

const originalUsers = MOCK_USERS.map((u) => ({ ...u }));
beforeEach(() => {
  loggedInAs(DEMO);
});
afterEach(() => {
  MOCK_USERS.splice(
    0,
    MOCK_USERS.length,
    ...originalUsers.map((u) => ({ ...u }))
  );
  vi.clearAllMocks();
});

const demo = () => MOCK_USERS.find((u) => u.id === DEMO.id) as UserRecord;

const profile = {
  name: "Demo Renamed",
  email: "demo@example.com",
  instrumentIds: ["guitar"],
};

describe("updateProfileAction", () => {
  it("saves the signed-in user's profile", async () => {
    expect(await updateProfileAction(profile)).toEqual({ ok: true });
    expect(demo()).toMatchObject(profile);
  });

  it("rejects anonymous visitors", async () => {
    loggedInAs(undefined);
    expect(await updateProfileAction(profile)).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    expect(demo().name).toBe("Demo");
  });

  it("rejects removed or unknown instruments", async () => {
    const results = await Promise.all(
      ["violin", "theremin"].map((id) =>
        updateProfileAction({ ...profile, instrumentIds: [id] })
      )
    );
    expect(results).toEqual([
      { ok: false, error: "Pick instruments from the list" },
      { ok: false, error: "Pick instruments from the list" },
    ]);
    expect(demo().instrumentIds).toEqual(["guitar", "bass"]);
  });

  it("rejects the same instrument twice", async () => {
    expect(
      await updateProfileAction({
        ...profile,
        instrumentIds: ["guitar", "guitar"],
      })
    ).toEqual({ ok: false, error: "Invalid input" });
  });
});
