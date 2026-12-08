import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";
import { MySessionCard } from "@/modules/sessions/components/manage/my-session-card";
import { NEW_SESSION_HREF } from "@/modules/sessions/routes";
import { listMySessions } from "@/modules/sessions/server";
import {
  canManageSessions,
  canSeeAllSessions,
} from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "My sessions · FI-g Jam Club" };

const MySessionsContent = async () => {
  const user = await getCurrentUser();
  if (!(user && canManageSessions(user.role))) {
    notFound();
  }
  const seesAll = canSeeAllSessions(user.role);
  // "Upcoming" depends on the time of the request (cacheComponents).
  await connection();
  const sessions = await listMySessions(user, new Date());

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="type-heading-xl">My sessions</h1>
          <p className="text-muted-foreground max-w-xl text-sm">
            {seesAll
              ? "Every upcoming session in the club, including drafts. As an admin you can open and edit any of them."
              : "Upcoming sessions you manage, including drafts you are still building."}
          </p>
        </div>
        <ButtonLink href={NEW_SESSION_HREF} variant="cta">
          New session
        </ButtonLink>
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-card edge border-border flex flex-col items-start gap-3 border-dashed p-6">
          <p className="text-muted-foreground">
            {seesAll
              ? "There are no upcoming sessions."
              : "You don't manage any upcoming session."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-5">
          {sessions.map((session) => (
            <li key={session.id}>
              <MySessionCard session={session} showManager={seesAll} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

// Managers' and admins' counterpart of My jams: the sessions they run.
export default function MySessionsPage() {
  return (
    <PageContainer width="narrow">
      <Suspense
        fallback={
          <>
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </>
        }
      >
        <MySessionsContent />
      </Suspense>
    </PageContainer>
  );
}
