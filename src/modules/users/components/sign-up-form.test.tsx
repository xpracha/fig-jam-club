import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { authClient } from "@/lib/auth-client";

import { SignUpForm } from "./sign-up-form";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/auth-client", () => ({
  authClient: { signUp: { email: vi.fn() } },
}));

const fillIn = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText("Name"), "Petra");
  await user.type(screen.getByLabelText("Surname"), "Nová");
  await user.type(screen.getByLabelText("Email"), "petra@example.com");
  await user.type(screen.getByLabelText("Password"), "secret-123");
};

const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Create account" }));

afterEach(() => {
  vi.clearAllMocks();
});

describe("SignUpForm", () => {
  it("needs the terms accepted before signing up (NFR-5)", async () => {
    const user = userEvent.setup();
    render(<SignUpForm />);

    await fillIn(user);
    await submit(user);

    expect(
      await screen.findByText(
        "Accept the terms and the privacy notice to sign up"
      )
    ).toBeInTheDocument();
    expect(authClient.signUp.email).not.toHaveBeenCalled();
  });

  it("links the privacy notice from the terms checkbox (NFR-5)", () => {
    render(<SignUpForm />);

    expect(
      screen.getByRole("link", { name: /privacy notice/u })
    ).toHaveAttribute("href", "/privacy");
  });

  it("sends the consents and goes to the waiting page (L22)", async () => {
    vi.mocked(authClient.signUp.email).mockResolvedValue({
      data: null,
      error: null,
    } as never);
    const user = userEvent.setup();
    render(<SignUpForm />);

    await fillIn(user);
    await user.click(
      screen.getByRole("checkbox", {
        name: "I accept the club rules and the privacy notice",
      })
    );
    await submit(user);

    expect(authClient.signUp.email).toHaveBeenCalledWith({
      name: "Petra",
      surname: "Nová",
      email: "petra@example.com",
      password: "secret-123",
      termsAccepted: true,
      photoConsent: false,
      callbackURL: "/waiting",
    });
    expect(replace).toHaveBeenCalledWith("/waiting");
  });

  it("sends the optional photo consent when ticked", async () => {
    vi.mocked(authClient.signUp.email).mockResolvedValue({
      data: null,
      error: null,
    } as never);
    const user = userEvent.setup();
    render(<SignUpForm />);

    await fillIn(user);
    await user.click(
      screen.getByRole("checkbox", { name: /accept the club rules/u })
    );
    await user.click(
      screen.getByRole("checkbox", { name: /photographed at jams/u })
    );
    await submit(user);

    expect(authClient.signUp.email).toHaveBeenCalledWith(
      expect.objectContaining({ termsAccepted: true, photoConsent: true })
    );
  });
});
