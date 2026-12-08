import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/modules/users/components/auth-card";
import { ResetPasswordForm } from "@/modules/users/components/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password · FI-g Jam Club",
};

// The emailed link goes through Better Auth, which checks the token and
// redirects here with ?token=… or, for a used or expired link,
// ?error=INVALID_TOKEN.
const ResetPasswordContent = async ({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) => {
  const { token, error } = await searchParams;
  if (error || typeof token !== "string" || token === "") {
    return (
      <>
        <Alert variant="error">
          This reset link is invalid or has expired. Ask for a new one.
        </Alert>
        <ButtonLink href="/forgot-password">Send a new link</ButtonLink>
      </>
    );
  }
  return <ResetPasswordForm token={token} />;
};

// Sets a new password from the emailed link (AUTH-2).
export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  return (
    <AuthCard
      title="Choose a new password"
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
      <Suspense fallback={<Skeleton className="h-56 w-full" />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
