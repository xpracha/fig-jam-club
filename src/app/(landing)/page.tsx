import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import {
  NextSessionCard,
  NextSessionCardSkeleton,
  NoNextSessionCard,
} from "@/modules/sessions/components/next-session-card";
import {
  PastSessions,
  PastSessionsSkeleton,
} from "@/modules/sessions/components/past-session-card";
import { PAST_SESSIONS_LIMIT } from "@/modules/sessions/constants";
import { getNextSession, getPastSessions } from "@/modules/sessions/server";
import { getAccess } from "@/modules/users/server";

import { CalendarLink, HeroActions, SignedOutActions } from "./hero-actions";

export const metadata: Metadata = {
  description:
    "Student music club at FI MUNI. Pick a song, sign up for an instrument slot and jam with other students every other Wednesday.",
};

// NextSession — the card of the next published session
const NextSession = async () => {
  await connection();
  const [session, access] = await Promise.all([
    getNextSession(new Date()),
    getAccess(),
  ]);
  return session ? (
    <NextSessionCard session={session} access={access} />
  ) : (
    <NoNextSessionCard access={access} />
  );
};

// RecentSessions — the latest finished sessions
const RecentSessions = async () => {
  await connection();
  const [sessions, access] = await Promise.all([
    getPastSessions(PAST_SESSIONS_LIMIT),
    getAccess(),
  ]);
  return <PastSessions sessions={sessions} access={access} />;
};

// Public landing page (Figma: 01 Landing).
export default function Home() {
  return (
    <main id="main" className="flex-1">
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 xl:grid-cols-[1fr_380px] xl:gap-16">
          <div className="flex min-w-0 flex-col items-start gap-6">
            <Badge variant="cta" raised>
              Student music club at FI MUNI
            </Badge>
            <h1 className="type-display max-sm:text-2xl">
              Play together.
              <br />
              Every other Wednesday.
            </h1>
            <p className="text-primary-foreground/80 max-w-xl">
              Pick a song from the setlist, sign up for an instrument slot and
              jam with other students. Listeners are always welcome.
            </p>
            <div className="flex flex-wrap gap-3">
              <Suspense fallback={<SignedOutActions />}>
                <HeroActions />
              </Suspense>
            </div>
          </div>

          <Suspense fallback={<NextSessionCardSkeleton />}>
            <NextSession />
          </Suspense>
        </div>
      </section>

      <section
        aria-labelledby="past-sessions"
        className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="past-sessions" className="type-heading-lg">
            Past sessions
          </h2>
          <Suspense>
            <CalendarLink />
          </Suspense>
        </div>

        <Suspense fallback={<PastSessionsSkeleton />}>
          <RecentSessions />
        </Suspense>
      </section>
    </main>
  );
}
