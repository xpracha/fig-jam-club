import type { ReactNode } from "react";

import { Logo } from "@/components/site-header/logo";

const STEPS = [
  "Register with email and password",
  "Admin approves your account",
  "Pick a song and an instrument",
];

// The auth pages. /login and /signup send a signed-in visitor away
// (RedirectSignedIn); the password pages stay open to everyone (AUTH-2).
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr] md:grid-cols-[minmax(0,7fr)_minmax(0,9fr)] md:grid-rows-none">
      <aside className="bg-foreground text-background flex flex-col gap-10 px-4 py-6 sm:px-10 md:py-12">
        <Logo />
        <div className="mt-auto hidden flex-col gap-5 md:flex">
          <p className="type-heading-xl text-5xl leading-tight">
            Your next jam starts here.
          </p>
          <p className="max-w-md opacity-75">
            Create an account, wait for an admin to approve it, then sign up for
            any free instrument slot on the setlist.
          </p>
          <ol className="flex list-inside list-decimal flex-col gap-2 text-sm">
            {STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </aside>
      <main className="flex items-start justify-center px-4 py-8 md:items-center">
        {children}
      </main>
    </div>
  );
}
