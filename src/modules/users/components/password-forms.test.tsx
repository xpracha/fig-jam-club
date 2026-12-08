import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { authClient } from "@/lib/auth-client";

import { ForgotPasswordForm } from "./forgot-password-form";
import { ResetPasswordForm } from "./reset-password-form";
import { SignInForm } from "./sign-in-form";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/auth-client", () => ({
  authClient: {
    requestPasswordReset: vi.fn(),
    resetPassword: vi.fn(),
    signIn: { email: vi.fn() },
  },
}));

afterEach(() => {
  vi.clearAllMocks();
});

describe("SignInForm", () => {
  it("links to the forgot-password page (AUTH-2)", () => {
    render(<SignInForm />);

    expect(
      screen.getByRole("link", { name: "Forgot password?" })
    ).toHaveAttribute("href", "/forgot-password");
  });
});

describe("ForgotPasswordForm (AUTH-2)", () => {
  it("asks for a reset link that lands on the reset page", async () => {
    vi.mocked(authClient.requestPasswordReset).mockResolvedValue({
      data: { status: true, message: "" },
      error: null,
    });
    const user = userEvent.setup();
    render(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText("Email"), "petra@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(authClient.requestPasswordReset).toHaveBeenCalledWith({
      email: "petra@example.com",
      redirectTo: "/reset-password",
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "If an account uses petra@example.com, we sent it a link"
    );
  });

  it("does not send an invalid email", async () => {
    const user = userEvent.setup();
    render(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText("Email"), "petra");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(
      await screen.findByText("Enter a valid email address")
    ).toBeInTheDocument();
    expect(authClient.requestPasswordReset).not.toHaveBeenCalled();
  });
});

describe("ResetPasswordForm (AUTH-2)", () => {
  it("sets the new password with the link's token and goes to log in", async () => {
    vi.mocked(authClient.resetPassword).mockResolvedValue({
      data: { status: true },
      error: null,
    });
    const user = userEvent.setup();
    render(<ResetPasswordForm token="tok-123" />);

    await user.type(screen.getByLabelText("New password"), "new-secret-123");
    await user.type(
      screen.getByLabelText("Repeat the new password"),
      "new-secret-123"
    );
    await user.click(screen.getByRole("button", { name: "Set new password" }));

    expect(authClient.resetPassword).toHaveBeenCalledWith({
      newPassword: "new-secret-123",
      token: "tok-123",
    });
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("does not submit when the passwords differ", async () => {
    const user = userEvent.setup();
    render(<ResetPasswordForm token="tok-123" />);

    await user.type(screen.getByLabelText("New password"), "new-secret-123");
    await user.type(
      screen.getByLabelText("Repeat the new password"),
      "new-secret-124"
    );
    await user.click(screen.getByRole("button", { name: "Set new password" }));

    expect(
      await screen.findByText("The passwords do not match")
    ).toBeInTheDocument();
    expect(authClient.resetPassword).not.toHaveBeenCalled();
  });
});
