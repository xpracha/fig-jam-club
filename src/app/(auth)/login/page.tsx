import type { Metadata } from "next";

export const metadata: Metadata = { title: "Log in · FI-g Jam Club" };

// Placeholder so typed routes (typedRoutes) accept links to this page.
export default function LoginPage() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-10 sm:px-6">
      <h1 className="type-heading-lg">Log in</h1>
      <p className="type-body text-muted-foreground">Coming soon.</p>
    </main>
  );
}
