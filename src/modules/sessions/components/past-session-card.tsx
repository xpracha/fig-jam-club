import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import { formatSessionDate } from "../format";
import { sessionHref } from "../routes";
import type { PastSession } from "../types";

interface PastSessionCardProps {
  session: PastSession;
}

export const PastSessionCard = ({ session }: PastSessionCardProps) => (
  <Card className="h-full">
    <CardContent>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <time
            dateTime={session.startsAt}
            className="text-muted-foreground text-xs"
          >
            {formatSessionDate(session.startsAt)}
          </time>
          <Badge variant="neutral" raised>
            Archived
          </Badge>
        </div>

        <h3 className="type-heading-md">
          <Link
            href={sessionHref(session.id)}
            className="rounded-control focus-ring hover:underline"
          >
            {session.title}
          </Link>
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
