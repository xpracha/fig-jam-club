import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent } from "@/components/ui/card";

import { formatSessionDateTime } from "../../format";
import { sessionEditHref, sessionHref } from "../../routes";
import type { ManagedSession } from "../../types";
import { SessionStatusBadge } from "../session-status-badge";

interface MySessionCardProps {
  session: ManagedSession;
  /** Admins see everyone's sessions, so the card names the manager. */
  showManager: boolean;
}

const plural = (n: number, word: string) =>
  `${n} ${n === 1 ? word : `${word}s`}`;

/** One upcoming session a manager runs, with how full it is. */
export const MySessionCard = ({ session, showManager }: MySessionCardProps) => {
  const headingId = `my-session-${session.id}`;
  return (
    <section aria-labelledby={headingId}>
      <Card>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <h2 id={headingId} className="type-heading-md">
                  {session.title}
                </h2>
                <p className="text-muted-foreground font-mono text-xs">
                  <time dateTime={session.startsAt}>
                    {formatSessionDateTime(session.startsAt)}
                  </time>{" "}
                  · {session.venue}
                  {showManager ? ` · ${session.manager ?? "No manager"}` : null}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ButtonLink
                  href={sessionHref(session.id)}
                  variant="outline"
                  size="sm"
                >
                  Open session
                </ButtonLink>
                <ButtonLink
                  href={sessionEditHref(session.id)}
                  variant="cta"
                  size="sm"
                >
                  Edit
                </ButtonLink>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SessionStatusBadge
                status={session.status}
                variant="long"
                raised
              />
              <Badge variant="neutral">
                {plural(session.songCount, "song")}
              </Badge>
              <Badge variant="neutral">
                {session.filledPlaces}/{session.totalPlaces} places filled
              </Badge>
              <Badge variant="neutral">
                {session.listenerCount}/{session.listenerCapacity} listeners
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
};
