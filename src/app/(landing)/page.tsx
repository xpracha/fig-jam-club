import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import {
  NextSessionCard,
  NextSessionCardSkeleton,
  NoNextSessionCard,
} from "@/modules/sessions/components/next-session-card";
import {
  PastSessions,
  PastSessionsSkeleton,
} from "@/modules/sessions/components/past-session-card";
import { getNextSession, getPastSessions } from "@/modules/sessions/server";

export const metadata: Metadata = {
  description:
    "Student music club at FI MUNI. Pick a song, sign up for an instrument slot and jam with other students every other Wednesday.",
};

const PAST_LIMIT = 3;

// NextSession — the card of the next published session
const NextSession = async () => {
  await connection();
  const session = await getNextSession(new Date());
  return session ? (
    <NextSessionCard session={session} />
  ) : (
    <NoNextSessionCard />
  );
};

// RecentSessions — the latest finished sessions
const RecentSessions = async () => {
  await connection();
  const sessions = await getPastSessions(PAST_LIMIT);
  return <PastSessions sessions={sessions} />;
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
              <ButtonLink href="/sessions" variant="cta">
                See upcoming sessions
              </ButtonLink>
              <ButtonLink href="/signup" variant="outline">
                Join the club
              </ButtonLink>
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
          <Link
            href="/sessions"
            className="font-heading rounded-control focus-ring inline-flex min-h-11 items-center text-sm font-bold hover:underline"
          >
            Open calendar →
          </Link>
        </div>

        <Suspense fallback={<PastSessionsSkeleton />}>
          <RecentSessions />
        </Suspense>
      </section>
    </main>
  );
}
