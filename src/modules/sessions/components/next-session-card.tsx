import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent } from "@/components/ui/card";

import { formatSessionDateTime } from "../format";
import { sessionHref } from "../routes";
import type { UpcomingSession } from "../types";

interface NextSessionCardProps {
  session: UpcomingSession;
}

export const NextSessionCard = ({ session }: NextSessionCardProps) => {
  const stats = [
    { label: "songs", value: session.songCount },
    { label: "free slots", value: session.freeSlotCount },
    { label: "musicians", value: session.musicianCount },
  ];

  return (
    <Card elevation="lg" className="w-full max-w-md">
      <CardContent>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="type-mono text-muted-foreground text-xs">
              Next session
            </span>
            {session.status === "SIGNUPS_OPEN" && (
              <Badge raised>Sign-ups open</Badge>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <h2 className="type-heading-lg">{session.title}</h2>
            <p className="text-muted-foreground font-mono text-sm">
              <time dateTime={session.startsAt}>
                {formatSessionDateTime(session.startsAt)}
              </time>
              <br />
              {session.venue}
            </p>
          </div>

          <dl className="flex gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse">
                <dt className="text-muted-foreground text-xs">{stat.label}</dt>
                <dd className="type-heading-lg text-primary">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <ButtonLink href={sessionHref(session.id)} variant="cta">
            View setlist
          </ButtonLink>
        </div>
      </CardContent>
    </Card>
  );
};
