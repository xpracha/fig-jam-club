import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { MyJamsList } from "@/modules/my-jams/components/my-jams-list";
import { listMyJams } from "@/modules/my-jams/server";
import { getCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "My jams · FI-g Jam Club" };

const MyJamsContent = async () => {
  const user = await getCurrentUser();
  if (!user) {
    notFound();
  }
  // "Upcoming" depends on the time of the request (cacheComponents).
  await connection();
  const jams = await listMyJams(user.id, new Date());

  return <MyJamsList initialJams={jams} />;
};

// Member's own upcoming sessions (Figma: 05 My jams, SIGN-6).
export default function MyJamsPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2">
        <h1 className="type-heading-xl">My jams</h1>
        <p className="text-muted-foreground max-w-xl text-sm">
          Upcoming sessions you are signed up to play in, including substitute
          queues. You can sign out of a slot or leave a queue while sign-ups are
          open.
        </p>
      </div>

      <Suspense
        fallback={
          <>
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </>
        }
      >
        <MyJamsContent />
      </Suspense>
    </main>
  );
}
