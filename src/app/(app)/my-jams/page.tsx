import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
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
  // getCurrentUser reads the request headers, so "now" is the request time.
  const jams = await listMyJams(user.id, new Date());

  return <MyJamsList jams={jams} />;
};

// Member's own upcoming sessions (Figma: 05 My jams, SIGN-6).
export default function MyJamsPage() {
  return (
    <PageContainer width="narrow">
      <div className="flex flex-col gap-2">
        <h1 className="type-heading-xl">My jams</h1>
        <p className="text-muted-foreground max-w-xl text-sm">
          Upcoming sessions you are signed up to play in or listen to, including
          substitute queues and the listener waitlist. You can give up a place
          while sign-ups are open.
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
    </PageContainer>
  );
}
