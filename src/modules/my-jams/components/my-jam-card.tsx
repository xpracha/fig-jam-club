import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent } from "@/components/ui/card";
import { formatSessionDateTime } from "@/modules/sessions/format";
import { sessionHref } from "@/modules/sessions/routes";

import type { MyJam, MySignup } from "../types";
import { MyListenerRow } from "./my-listener-row";
import { MySignupRow } from "./my-signup-row";

interface MyJamCardProps {
  jam: MyJam;
  onLeave: (signup: MySignup) => void;
  /** Give up the listener place, or leave the listener waitlist. */
  onLeaveListeners: () => void;
}

/**
 * One upcoming session with the songs the member plays or waits for, or
 * their listener place.
 */
export const MyJamCard = ({
  jam,
  onLeave,
  onLeaveListeners,
}: MyJamCardProps) => {
  // Queued sign-ups are not slots yet, so they are not counted.
  const slotCount = jam.signups.filter((s) => s.status === "playing").length;
  const headingId = `jam-${jam.id}`;
  // Sign-ups can change only while they are open (same rule as the session page).
  const canLeave = jam.status === "SIGNUPS_OPEN";

  return (
    <section aria-labelledby={headingId}>
      <Card>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <h2 id={headingId} className="type-heading-md">
                  {jam.title}
                </h2>
                <p className="text-muted-foreground font-mono text-xs">
                  <time dateTime={jam.startsAt}>
                    {formatSessionDateTime(jam.startsAt)}
                  </time>{" "}
                  · {jam.venue}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {slotCount > 0 && (
                  <Badge raised>
                    {slotCount} {slotCount === 1 ? "slot" : "slots"}
                  </Badge>
                )}
                <ButtonLink
                  href={sessionHref(jam.id)}
                  variant="outline"
                  size="sm"
                >
                  Open session
                </ButtonLink>
              </div>
            </div>

            <ul className="flex flex-col gap-2">
              {jam.signups.map((signup) => (
                <MySignupRow
                  key={signup.id}
                  signup={signup}
                  disabled={!canLeave}
                  onLeave={() => onLeave(signup)}
                />
              ))}
              {jam.listener ? (
                <MyListenerRow
                  listener={jam.listener}
                  sessionTitle={jam.title}
                  disabled={!canLeave}
                  onLeave={onLeaveListeners}
                />
              ) : null}
            </ul>
          </div>
        </CardContent>
      </Card>
    </section>
  );
};
