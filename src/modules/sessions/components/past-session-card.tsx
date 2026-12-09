import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { SkeletonText } from "@/components/ui/skeleton";
import type { Access } from "@/modules/users/types";

import { PAST_SESSIONS_LIMIT } from "../constants";
import { formatSessionDate } from "../format";
import { sessionHref } from "../routes";
import type { PastSession } from "../types";
import { SessionStatusBadge } from "./session-status-badge";

interface PastSessionCardProps {
  session: PastSession;
  /** Who looks: only approved accounts may open the session (#108). */
  access?: Access;
}

export const PastSessionCard = ({
  session,
  access = "approved",
}: PastSessionCardProps) => (
  <Card className="relative h-full">
    <CardContent>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <time
            dateTime={session.startsAt}
            className="text-muted-foreground text-xs"
          >
            {formatSessionDate(session.startsAt)}
          </time>
          <SessionStatusBadge status={session.status} raised />
        </div>

        <h3 className="type-heading-md">
          {access === "approved" ? (
            <Link
              href={sessionHref(session.id)}
              // The whole card is the link's tap area (NFR-1).
              className="rounded-control focus-ring after:rounded-card after:absolute after:inset-0 hover:underline"
            >
              {session.title}
            </Link>
          ) : (
            session.title
          )}
        </h3>

        <ol className="list-inside list-decimal text-sm">
          {session.setlist.map((song) => (
            <li key={`${song.title}-${song.artist}`}>
              {song.title} – {song.artist}
            </li>
          ))}
        </ol>
      </div>
    </CardContent>
  </Card>
);

// PastSessions — cards of past sessions, or a note when there are none
export const PastSessions = ({
  sessions,
  access = "approved",
}: {
  sessions: PastSession[];
  access?: Access;
}) =>
  sessions.length > 0 ? (
    <ul className="grid gap-5 md:grid-cols-3">
      {sessions.map((session) => (
        <li key={session.id}>
          <PastSessionCard session={session} access={access} />
        </li>
      ))}
    </ul>
  ) : (
    <p className="type-body text-muted-foreground">No past sessions yet.</p>
  );

// PastSessionsSkeleton — placeholder for the past session cards
export const PastSessionsSkeleton = () => (
  <div className="grid gap-5 md:grid-cols-3">
    {Array.from({ length: PAST_SESSIONS_LIMIT }, (_card, card) => (
      <Card key={card} className="h-full">
        <CardContent>
          <div className="flex flex-col gap-3">
            <p className="text-xs">
              <SkeletonText className="w-24" />
            </p>
            <p className="type-heading-md">
              <SkeletonText className="w-44" />
            </p>
            <p className="text-sm">
              <SkeletonText className="w-52" />
              <SkeletonText className="w-48" />
              <SkeletonText className="w-40" />
            </p>
          </div>
        </CardContent>
      </Card>
    ))}
  </div>
);
