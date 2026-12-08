import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/modules/users/components/auth-card";
import { ForgotPasswordForm } from "@/modules/users/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password · FI-g Jam Club",
};

// Emails a link to reset the password (AUTH-2).
export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot password"
      footer={
        <>
          Remembered it?{" "}
          <Link
            href="/login"
            className="text-primary focus-ring rounded-control font-bold hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <p className="text-muted-foreground text-sm">
        Enter the email of your account and we&apos;ll send you a link to choose
        a new password.
      </p>
      <ForgotPasswordForm />
    </AuthCard>
  );
}
