// @vitest-environment node
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/server/auth/config";

import { config, isOpenToPending, proxy } from "./proxy";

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

describe("proxy (AUTH-3, #108)", () => {
  it.each([
    "/sessions",
    "/sessions/funk-soul-jam",
    "/songs",
    "/my-jams",
    "/waiting",
    "/profile",
  ])("sends a signed-out visitor from %s to the login page", async (path) => {
    const response = await proxy(request(path));

    expect(response.status).toBe(307);
    expect(redirectedTo(response)).toBe("http://localhost:3000/login");
    expect(auth.api.getSession).not.toHaveBeenCalled();
  });

  it("sends a visitor with a stale session cookie to the login page", async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue(null);

    const response = await proxy(request("/songs", SESSION_COOKIE));

    expect(redirectedTo(response)).toBe("http://localhost:3000/login");
  });

  it("lets a signed-out visitor open the landing page", async () => {
    const response = await proxy(request("/"));

    expect(redirectedTo(response)).toBeNull();
  });

  it.each([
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

  it.each(["/", "/profile", "/waiting"])(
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
});

describe("isOpenToPending", () => {
  it("matches the landing, the profile and the waiting page, not look-alikes", () => {
    expect(isOpenToPending("/")).toBe(true);
    expect(isOpenToPending("/profile")).toBe(true);
    expect(isOpenToPending("/waiting")).toBe(true);
    expect(isOpenToPending("/profiles")).toBe(false);
    expect(isOpenToPending("/sessions")).toBe(false);
  });
});

const runsOn = (path: string) =>
  unstable_doesMiddlewareMatch({ config, url: `http://localhost:3000${path}` });

describe("proxy matcher", () => {
  // A signed-out visitor must reach them to log in, reset a password (AUTH-2)
  // or read the privacy notice before signing up (NFR-5).
  it.each([
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/reset-password?token=abc",
    "/privacy",
  ])("leaves the auth page %s alone", (path) => {
    expect(runsOn(path)).toBe(false);
  });

  it.each(["/api/auth/reset-password/abc", "/favicon.ico", "/logo.svg"])(
    "leaves %s alone",
    (path) => {
      expect(runsOn(path)).toBe(false);
    }
  );

  it.each(["/", "/sessions", "/songs", "/profile", "/waiting"])(
    "runs on the app page %s",
    (path) => {
      expect(runsOn(path)).toBe(true);
    }
  );
});
