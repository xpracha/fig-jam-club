// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/server/auth/config";

import { isOpenToPending, proxy } from "./proxy";

vi.mock("@/server/auth/config", () => ({
  auth: { api: { getSession: vi.fn() } },
}));

type Session = Awaited<ReturnType<typeof auth.api.getSession>>;

const SESSION_COOKIE = "better-auth.session_token=token.signature";

const request = (path: string, cookie?: string) =>
  new NextRequest(new URL(path, "http://localhost:3000"), {
    headers: cookie ? { cookie } : {},
  });

const signedInWith = (accountStatus: "PENDING" | "APPROVED") =>
  vi
    .mocked(auth.api.getSession)
    .mockResolvedValue({ user: { accountStatus } } as Session);

const redirectedTo = (response: Response) => response.headers.get("location");

beforeEach(() => {
  vi.mocked(auth.api.getSession).mockReset();
});

describe("proxy (AUTH-3)", () => {
  it.each([
    "/",
    "/sessions",
    "/sessions/funk-soul-jam",
    "/songs",
    "/my-jams",
    "/admin/users",
  ])("sends a pending account from %s to the waiting page", async (path) => {
    signedInWith("PENDING");

    const response = await proxy(request(path, SESSION_COOKIE));

    expect(response.status).toBe(307);
    expect(redirectedTo(response)).toBe("http://localhost:3000/waiting");
  });

  it.each(["/profile", "/waiting"])(
    "lets a pending account open %s",
    async (path) => {
      signedInWith("PENDING");

      const response = await proxy(request(path, SESSION_COOKIE));

      expect(redirectedTo(response)).toBeNull();
    }
  );

  it("lets an approved account through", async () => {
    signedInWith("APPROVED");

    const response = await proxy(request("/songs", SESSION_COOKIE));

    expect(redirectedTo(response)).toBeNull();
  });

  it("doesn't read the session of a visitor without a session cookie", async () => {
    const response = await proxy(request("/sessions"));

    expect(redirectedTo(response)).toBeNull();
    expect(auth.api.getSession).not.toHaveBeenCalled();
  });
});

describe("isOpenToPending", () => {
  it("matches the profile and the waiting page, not look-alikes", () => {
    expect(isOpenToPending("/profile")).toBe(true);
    expect(isOpenToPending("/waiting")).toBe(true);
    expect(isOpenToPending("/profiles")).toBe(false);
    expect(isOpenToPending("/sessions")).toBe(false);
  });
});
