import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/modules/users/components/auth-card";
import { SignUpForm } from "@/modules/users/components/sign-up-form";

export const metadata: Metadata = { title: "Sign up · FI-g Jam Club" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Create account"
      footer={
        <>
          Already a member?{" "}
          <Link
            href="/login"
            className="text-primary focus-ring rounded-control font-bold hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthCard>
  );
}
