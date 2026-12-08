import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/modules/users/components/auth-card";
import { RedirectSignedIn } from "@/modules/users/components/redirect-signed-in";
import { SignInForm } from "@/modules/users/components/sign-in-form";

export const metadata: Metadata = { title: "Log in · FI-g Jam Club" };

export default function LoginPage() {
  return (
    <>
      <Suspense>
        <RedirectSignedIn />
      </Suspense>
      <AuthCard
        title="Log in"
        footer={
          <>
            New here?{" "}
            <Link
              href="/signup"
              className="text-primary focus-ring rounded-control font-bold hover:underline"
            >
              Create an account
            </Link>
          </>
        }
      >
        <SignInForm />
      </AuthCard>
    </>
  );
}
